import 'server-only';
import { missionConfig } from './config';
import { sendKitEmail } from './email';
import type { OrderResponse, VerifyResponse } from './kit';
import { getMission, updateMission, type MissionRecord } from './notion';
import {
  createOrder,
  getOrder,
  getOrderPayments,
  getPayment,
  isCheckoutSignatureValid,
  isKitPayment,
  orderMissionId,
  settle,
  type RazorpayOrder,
  type RazorpayPayment,
} from './razorpay';
import { downloadPath } from './token';

/** A rejected request, as opposed to an upstream failure. */
export class PaymentRejected extends Error {}

const paid = (missionId: string) =>
  ({ state: 'paid', downloadUrl: downloadPath(missionId) }) as const;

/**
 * Opens checkout for a mission, reusing the open order. Also the recovery path: a
 * visitor whose browser closed after paying gets their download, not a second charge.
 */
export async function startCheckout(missionId: string): Promise<OrderResponse> {
  const mission = await getMission(missionId);
  if (mission.paymentStatus === 'Paid') return paid(missionId);

  let order: RazorpayOrder | null = null;
  // A refunded order stays `paid` at Razorpay, so buying again needs a new one.
  if (mission.orderId && mission.paymentStatus !== 'Refunded') {
    order = await getOrder(mission.orderId).catch(() => null);
    if (order && order.status !== 'created') {
      for (const attempt of await getOrderPayments(order.id)) {
        const payment = await settle(attempt);
        if (payment.status === 'captured' && isKitPayment(payment)) {
          await fulfil(mission, payment);
          return paid(missionId);
        }
      }
      // Paid, but nothing left to honour (refunded): this order cannot be paid again.
      if (order.status === 'paid') order = null;
    }
  }

  if (!order) {
    order = await createOrder(missionId);
    await updateMission(missionId, { orderId: order.id, paymentStatus: 'Order created' });
  }
  return {
    state: 'order',
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: missionConfig().razorpayKeyId,
  };
}

/** Confirms what the browser reports: signature first, then Razorpay's own record. */
export async function confirmPayment(args: {
  missionId: string;
  orderId: string;
  paymentId: string;
  signature: string;
}): Promise<VerifyResponse> {
  if (!isCheckoutSignatureValid(args.orderId, args.paymentId, args.signature))
    throw new PaymentRejected('signature');

  const [order, reported] = await Promise.all([getOrder(args.orderId), getPayment(args.paymentId)]);
  if (orderMissionId(order) !== args.missionId) throw new PaymentRejected('mission');
  if (reported.order_id !== order.id || !isKitPayment(reported))
    throw new PaymentRejected('amount');

  const payment = await settle(reported);
  if (payment.status === 'failed' || payment.status === 'refunded')
    throw new PaymentRejected('status');
  if (payment.status !== 'captured') return { state: 'pending' };

  await fulfil(await getMission(args.missionId), payment);
  return paid(args.missionId);
}

/** Records a captured payment once and emails the kit. Safe to run repeatedly. */
async function fulfil(mission: MissionRecord, payment: RazorpayPayment): Promise<void> {
  const alreadyPaid = mission.paymentStatus === 'Paid';
  if (alreadyPaid && mission.paymentId !== payment.id) {
    await updateMission(mission.id, {
      notes: `Second payment ${payment.id} received for this mission. Refund it in Razorpay.`,
    });
    return;
  }
  if (alreadyPaid && mission.delivery === 'Emailed') return;

  const paidAt = new Date().toISOString();
  if (!alreadyPaid) {
    await updateMission(mission.id, {
      paymentStatus: 'Paid',
      paymentId: payment.id,
      orderId: payment.order_id ?? undefined,
      paidAt,
      delivery: 'Link ready',
    });
  }

  // The payment is recorded and the page shows the download, so an email problem must not fail it.
  try {
    const sent = await sendKitEmail({
      missionId: mission.id,
      name: mission.name,
      to: mission.email,
      paymentId: payment.id,
      paidAt,
    });
    if (sent) await updateMission(mission.id, { delivery: 'Emailed' });
  } catch (error) {
    console.error('[mission] kit email failed', error instanceof Error ? error.message : '');
    await updateMission(mission.id, { delivery: 'Email failed' }).catch(() => undefined);
  }
}

export type WebhookEvent = {
  event: string;
  payload?: { payment?: { entity?: RazorpayPayment } };
};

const HANDLED_EVENTS = ['payment.captured', 'order.paid', 'payment.failed', 'refund.processed'];

/** Applies a signature-checked webhook. Events for other products are ignored. */
export async function applyWebhook({ event, payload }: WebhookEvent): Promise<void> {
  const payment = payload?.payment?.entity;
  if (!payment?.order_id || !HANDLED_EVENTS.includes(event) || !isKitPayment(payment)) return;

  const missionId = orderMissionId(await getOrder(payment.order_id));
  if (!missionId) return;
  const mission = await getMission(missionId);

  if (event === 'payment.failed') {
    // Razorpay does not order events: a late failure must not undo a success.
    if (mission.paymentStatus !== 'Paid' && mission.paymentStatus !== 'Refunded')
      await updateMission(missionId, {
        paymentStatus: 'Failed',
        notes: payment.error_description ?? 'Payment failed',
      });
    return;
  }
  if (event === 'refund.processed') {
    if (mission.paymentId === payment.id && (payment.amount_refunded ?? 0) >= payment.amount)
      await updateMission(missionId, { paymentStatus: 'Refunded' });
    return;
  }

  // A redelivered event can arrive after a refund: ask Razorpay for the current state.
  const current = await getPayment(payment.id);
  if (current.status === 'captured') await fulfil(mission, current);
}
