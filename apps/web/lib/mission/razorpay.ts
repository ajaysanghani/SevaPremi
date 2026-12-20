import 'server-only';
import { createHmac } from 'node:crypto';
import { missionConfig } from './config';
import { KIT_AMOUNT_PAISE, KIT_CURRENCY } from './kit';
import { safeEqual } from './token';

const API = 'https://api.razorpay.com/v1';
/** Marks our orders: the Razorpay account may also serve other products. */
const PRODUCT = 'm2m-starter-kit';

export type RazorpayOrder = {
  id: string;
  amount: number;
  currency: string;
  status: 'created' | 'attempted' | 'paid';
  notes: Record<string, string> | [];
};

export type RazorpayPayment = {
  id: string;
  order_id: string | null;
  amount: number;
  amount_refunded?: number;
  currency: string;
  status: 'created' | 'authorized' | 'captured' | 'refunded' | 'failed';
  error_description?: string | null;
};

async function call<T>(path: string, body?: unknown): Promise<T> {
  const { razorpayKeyId, razorpayKeySecret } = missionConfig();
  const credentials = Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString('base64');
  const res = await fetch(`${API}${path}`, {
    method: body ? 'POST' : 'GET',
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Basic ${credentials}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Razorpay ${path.split('/')[1]} failed with ${res.status}`);
  return (await res.json()) as T;
}

export const createOrder = (missionId: string) =>
  call<RazorpayOrder>('/orders', {
    amount: KIT_AMOUNT_PAISE,
    currency: KIT_CURRENCY,
    receipt: missionId.replaceAll('-', ''),
    notes: { product: PRODUCT, mission_id: missionId },
  });

const id = encodeURIComponent;
export const getOrder = (orderId: string) => call<RazorpayOrder>(`/orders/${id(orderId)}`);
export const getPayment = (paymentId: string) =>
  call<RazorpayPayment>(`/payments/${id(paymentId)}`);
export const getOrderPayments = async (orderId: string) =>
  (await call<{ items: RazorpayPayment[] }>(`/orders/${id(orderId)}/payments`)).items;

/** Accounts without auto-capture leave payments `authorized`; capture those ourselves. */
export async function settle(payment: RazorpayPayment): Promise<RazorpayPayment> {
  if (payment.status !== 'authorized' || !isKitPayment(payment)) return payment;
  try {
    return await call<RazorpayPayment>(`/payments/${id(payment.id)}/capture`, {
      amount: payment.amount,
      currency: payment.currency,
    });
  } catch {
    // Auto-capture may have won the race: trust what Razorpay reports now.
    return getPayment(payment.id);
  }
}

/** The mission an order belongs to, or null when the order is not for the Starter Kit. */
export function orderMissionId(order: RazorpayOrder): string | null {
  const notes = Array.isArray(order.notes) ? {} : order.notes;
  return notes.product === PRODUCT ? (notes.mission_id ?? null) : null;
}

export function isKitPayment(p: Pick<RazorpayPayment, 'amount' | 'currency'>): boolean {
  return p.amount === KIT_AMOUNT_PAISE && p.currency === KIT_CURRENCY;
}

const hmac = (secret: string, body: string) =>
  createHmac('sha256', secret).update(body).digest('hex');

export function isCheckoutSignatureValid(orderId: string, paymentId: string, signature: string) {
  const { razorpayKeySecret } = missionConfig();
  return (
    razorpayKeySecret !== '' &&
    safeEqual(hmac(razorpayKeySecret, `${orderId}|${paymentId}`), signature)
  );
}

export function isWebhookSignatureValid(rawBody: string, signature: string) {
  const { razorpayWebhookSecret } = missionConfig();
  return razorpayWebhookSecret !== '' && safeEqual(hmac(razorpayWebhookSecret, rawBody), signature);
}
