'use server';

import { createHmac } from 'node:crypto';
import Razorpay from 'razorpay';
import { checkoutSchema } from '@sevapremi/validators';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { isSahayogBazaarCheckoutEnabled } from '@/lib/sahayog-bazaar/flags';

export type CheckoutResult =
  | {
      ok: true;
      orderId: string;
      orderNo: string;
      razorpayOrderId: string;
      amountPaise: number;
      keyId: string;
    }
  | { ok: false; error: string };

// Place the order (reserves stock), create a Razorpay order, attach the payment,
// and return what the client needs to open the Razorpay modal. Stock is released
// automatically if Razorpay order creation fails.
export async function startCheckout(input: unknown): Promise<CheckoutResult> {
  if (!isSahayogBazaarCheckoutEnabled()) {
    return { ok: false, error: 'Checkout is not available yet.' };
  }

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid checkout details.' };
  }
  const data = parsed.data;

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return { ok: false, error: 'Payments are not configured yet. Please try again later.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please sign in to check out.' };

  // 1. Place the order (drop-ship — no Kendra, no platform inventory; ADR 012).
  const { data: order, error: placeErr } = await supabase.rpc('sevashop_place_order_dropship', {
    p_fulfillment: data.fulfillmentMethod,
    p_contact_name: data.contactName,
    p_contact_phone: data.contactPhone,
    p_shipping_address: data.shippingAddress || null,
    p_items: data.items.map((i) => ({ product_id: i.productId, qty: i.qty })),
  });

  if (placeErr || !order) {
    const msg = placeErr?.message ?? '';
    return {
      ok: false,
      error: msg.includes('not available')
        ? 'An item in your cart just became unavailable. Please review your cart.'
        : 'Could not place your order. Please try again.',
    };
  }

  const placed = order as {
    id: string;
    order_no: string;
    total_paise: number;
  };

  const admin = await createAdminClient();

  // Cancel the just-placed order (releases reserved stock) and return an error.
  const abort = async (error: string): Promise<CheckoutResult> => {
    await supabase.rpc('sevashop_order_transition', {
      p_order_id: placed.id,
      p_status: 'cancelled',
      p_reason: 'checkout_aborted',
    });
    return { ok: false, error };
  };

  // 2. ADR 012 D3: SevaPremi captures the FULL payment (no Route split at capture).
  // Merchants are settled out of band from sevashop_order_items.merchant_payable_paise
  // via a RazorpayX payout (separate engine). SevaPremi therefore holds the prepaid
  // principal until settlement — the scoped hard-rule-6 carve-out, per ADR 012. (Live
  // money is gated on the nodal/escrow + payment-aggregator sign-off; test keys move
  // no real money so the flow is safe to build and pilot now.)
  try {
    const rzp = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const rzpOrder = await rzp.orders.create({
      amount: placed.total_paise,
      currency: 'INR',
      receipt: placed.order_no,
      notes: { kind: 'sevashop', order_id: placed.id, order_no: placed.order_no },
    });

    const { error: attachErr } = await admin.rpc('sevashop_attach_payment', {
      p_order_id: placed.id,
      p_razorpay_order_id: rzpOrder.id,
      p_amount_paise: placed.total_paise,
      p_splits: [],
    });
    if (attachErr) throw attachErr;

    return {
      ok: true,
      orderId: placed.id,
      orderNo: placed.order_no,
      razorpayOrderId: rzpOrder.id,
      amountPaise: placed.total_paise,
      keyId,
    };
  } catch (err) {
    console.error('[sevashop/checkout]', err);
    // Surface the underlying gateway reason (helps diagnose key/config issues).
    const e = err as {
      statusCode?: number;
      error?: { description?: string };
      message?: string;
    };
    const reason = e?.error?.description || e?.message || 'unknown error';
    return abort(`Could not start payment: ${reason}. Your cart has not been charged.`);
  }
}

// Verify a Razorpay payment in the browser success-callback (signature check) and
// confirm the order immediately — independent of the webhook. The webhook remains
// a backstop; sevashop_record_payment is idempotent so double-capture is a no-op.
export async function verifyPayment(input: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<{ ok: boolean }> {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !input.razorpayPaymentId || !input.razorpaySignature) return { ok: false };

  // Razorpay Orders signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret).
  const expected = createHmac('sha256', secret)
    .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
    .digest('hex');
  if (expected !== input.razorpaySignature) {
    console.error('[sevashop/verifyPayment] signature mismatch', input.razorpayOrderId);
    return { ok: false };
  }

  const admin = await createAdminClient();
  const { error } = await admin.rpc('sevashop_record_payment', {
    p_razorpay_order_id: input.razorpayOrderId,
    p_razorpay_payment_id: input.razorpayPaymentId,
    p_status: 'captured',
    p_method: null,
    p_raw: { source: 'client_handler' },
  });
  if (error) {
    console.error('[sevashop/verifyPayment]', error.message);
    return { ok: false };
  }
  return { ok: true };
}
