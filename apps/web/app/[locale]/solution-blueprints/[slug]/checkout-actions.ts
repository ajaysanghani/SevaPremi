'use server';

import { createHmac } from 'node:crypto';
import Razorpay from 'razorpay';
import {
  blueprintCheckoutInput,
  blueprintVerifyInput,
  blueprintPromoLookupInput,
  computePromoDiscount,
  PromoDiscountKindSchema,
} from '@sevapremi/validators';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { isBlueprintCheckoutEnabled } from '@/lib/blueprints/flags';
import { track } from '@sevapremi/analytics';

export type StartCheckoutResult =
  | { ok: true; orderId: string; razorpayOrderId: string; amountPaise: number; keyId: string }
  | { ok: false; error: string };

export type PromoLookupResult = { ok: true; discountPaise: number } | { ok: false; error: string };

// ---------------------------------------------------------------------------
// lookupPromoCode — validate a promo code and compute the preview discount.
// Does NOT increment uses_count — that happens atomically in blueprint_place_order.
// Client calls this on "Apply" click to show the discounted split before checkout.
// ---------------------------------------------------------------------------
export async function lookupPromoCode(input: unknown): Promise<PromoLookupResult> {
  const parsed = blueprintPromoLookupInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid promo input.' };
  }
  const { code, blueprint_content_id, designer_paise } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to apply a promo code.' };

  const { data: promo, error: promoErr } = await supabase
    .from('blueprint_promo_codes')
    .select(
      'discount_kind, discount_value, blueprint_content_id, designer_optin_required, valid_from, valid_to, max_uses, uses_count',
    )
    .eq('code', code)
    .single();

  if (promoErr || !promo) return { ok: false, error: 'Promo code not found.' };

  const now = new Date();
  if (now < new Date(promo.valid_from) || now > new Date(promo.valid_to)) {
    return { ok: false, error: 'This promo code has expired or is not yet active.' };
  }

  if (promo.max_uses !== null && promo.uses_count >= promo.max_uses) {
    return { ok: false, error: 'This promo code has reached its maximum uses.' };
  }

  if (promo.blueprint_content_id !== null && promo.blueprint_content_id !== blueprint_content_id) {
    return { ok: false, error: 'This promo code is not valid for this blueprint.' };
  }

  if (promo.designer_optin_required) {
    const { data: listing } = await supabase
      .from('blueprint_listings')
      .select('promo_opt_in')
      .eq('blueprint_content_id', blueprint_content_id)
      .single();
    if (!listing?.promo_opt_in) {
      return { ok: false, error: 'This blueprint does not accept promo discounts.' };
    }
  }

  const kindResult = PromoDiscountKindSchema.safeParse(promo.discount_kind);
  if (!kindResult.success) return { ok: false, error: 'Invalid promo code configuration.' };

  const discountPaise = computePromoDiscount(kindResult.data, promo.discount_value, designer_paise);

  return { ok: true, discountPaise };
}

// ---------------------------------------------------------------------------
// startBlueprintCheckout — place the order (records the 3-way split snapshot via
// SECURITY DEFINER RPC), create a Razorpay order with Route transfers to the
// designer + NGO linked accounts (split AT CAPTURE; platform keeps the
// remainder), attach the payment, and return what the client needs to open the
// Razorpay modal. The buyer is never charged if Razorpay order creation fails.
// ---------------------------------------------------------------------------
export async function startBlueprintCheckout(input: unknown): Promise<StartCheckoutResult> {
  if (!isBlueprintCheckoutEnabled()) {
    return { ok: false, error: 'Checkout is not available yet.' };
  }

  const parsed = blueprintCheckoutInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid checkout details.' };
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
  if (!user) return { ok: false, error: 'Please sign in to buy this Blueprint.' };

  // 1. Place the order (validates listing/amount/NGO, asserts payees payable,
  //    snapshots the split, applies promo discount). The RPC raises on any gate
  //    failure. p_amount_paise is the full listing price; the RPC computes the
  //    buyer_pays amount after applying the discount.
  const { data: order, error: placeErr } = await supabase.rpc('blueprint_place_order', {
    p_blueprint_content_id: data.blueprint_content_id,
    p_ngo_stakeholder_id: data.ngo_stakeholder_id,
    p_amount_paise: data.amount_paise,
    p_promo_code: data.promo_code ?? null,
  });
  if (placeErr || !order) {
    return { ok: false, error: friendlyPlaceError(placeErr?.message) };
  }
  const placed = order as { id: string; order_no: string; amount_paise: number };

  const admin = await createAdminClient();

  // 2. Read the split rows to build the Route transfers (designer + NGO only;
  //    the platform share is the remainder that stays in the SevaPremi account).
  const { data: splits } = await admin
    .from('blueprint_payment_splits')
    .select('payee_kind, payee_account_ref, amount_paise')
    .eq('order_id', placed.id);

  const transfers = (splits ?? [])
    .filter(
      (s) =>
        (s.payee_kind === 'designer' || s.payee_kind === 'ngo') &&
        s.payee_account_ref &&
        (s.amount_paise as number) > 0,
    )
    .map((s) => ({
      account: s.payee_account_ref as string,
      amount: s.amount_paise as number,
      currency: 'INR',
    }));

  try {
    const rzp = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const rzpOrder = await rzp.orders.create({
      amount: placed.amount_paise,
      currency: 'INR',
      receipt: placed.order_no,
      notes: { kind: 'blueprint', order_id: placed.id, order_no: placed.order_no },
      transfers,
    });

    const { error: attachErr } = await admin.rpc('blueprint_attach_payment', {
      p_order_id: placed.id,
      p_razorpay_order_id: rzpOrder.id,
    });
    if (attachErr) throw attachErr;

    void track({
      event: 'blueprint_purchase_started',
      locale: 'en',
      entity_type: 'solution_blueprint',
      entity_id: data.blueprint_content_id,
      stage: 'blueprint_checkout',
      viewer_personas: [],
      amount_paise: placed.amount_paise,
      has_promo: Boolean(data.promo_code),
      ngo_stakeholder_id: data.ngo_stakeholder_id,
    });

    return {
      ok: true,
      orderId: placed.id,
      razorpayOrderId: rzpOrder.id,
      amountPaise: placed.amount_paise,
      keyId,
    };
  } catch (err) {
    const e = err as { error?: { description?: string }; message?: string };
    const reason = e?.error?.description || e?.message || 'unknown error';
    // Log only the gateway description — never the raw error (it can carry
    // linked-account ids / request context).
    console.error('[blueprint/checkout]', reason);
    // The order stays 'created' (no entitlement granted); nothing was charged.
    return { ok: false, error: `Could not start payment: ${reason}. You have not been charged.` };
  }
}

// ---------------------------------------------------------------------------
// verifyBlueprintPayment — browser success-handler backstop. Verifies the
// Razorpay signature and records the capture (idempotent with the webhook).
// ---------------------------------------------------------------------------
export async function verifyBlueprintPayment(input: unknown): Promise<{ ok: boolean }> {
  const parsed = blueprintVerifyInput.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return { ok: false };

  const expected = createHmac('sha256', secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');
  if (expected !== razorpay_signature) {
    console.error('[blueprint/verifyPayment] signature mismatch', razorpay_order_id);
    return { ok: false };
  }

  const admin = await createAdminClient();
  const { error } = await admin.rpc('blueprint_record_payment', {
    p_razorpay_order_id: razorpay_order_id,
    p_razorpay_payment_id: razorpay_payment_id,
    p_status: 'captured',
    p_raw: { source: 'client_handler' },
  });
  if (error) {
    console.error('[blueprint/verifyPayment]', error.message);
    return { ok: false };
  }

  // Fire blueprint_purchased after confirmed capture (fire-and-forget).
  const { data: orderRow } = await admin
    .from('blueprint_orders')
    .select('blueprint_content_id, amount_paise')
    .eq('razorpay_order_id', razorpay_order_id)
    .maybeSingle();
  if (orderRow) {
    void track({
      event: 'blueprint_purchased',
      locale: 'en',
      entity_type: 'solution_blueprint',
      entity_id: (orderRow as { blueprint_content_id: string }).blueprint_content_id,
      stage: 'blueprint_purchased',
      viewer_personas: [],
      amount_paise: (orderRow as { amount_paise: number }).amount_paise,
      razorpay_payment_id,
    });
  }

  return { ok: true };
}

function friendlyPlaceError(msg: string | undefined): string {
  const m = msg ?? '';
  if (m.includes('already own')) return 'You already own this Blueprint.';
  if (m.includes('payout account is not ready'))
    return 'Blueprint payout account is not ready yet. Try again later.';
  if (m.includes('not for sale')) return 'This Blueprint is not for sale.';
  if (m.includes('NGO')) return 'Please choose a valid NGO to support.';
  if (m.includes('amount')) return 'The amount entered is not valid for this Blueprint.';
  if (m.includes('your own')) return 'You cannot buy your own Blueprint.';
  if (m.includes('promo code not found')) return 'Promo code not found. Check and try again.';
  if (m.includes('not active')) return 'That promo code is no longer active.';
  if (m.includes('maximum uses')) return 'This promo code has already been fully redeemed.';
  if (m.includes('not valid for this blueprint'))
    return 'This promo code is not valid for this Blueprint.';
  if (m.includes('not enabled promo discounts'))
    return 'This Blueprint does not accept promo discounts.';
  return 'Could not start checkout. Please try again.';
}
