import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { razorpayPaymentEntitySchema } from '@sevapremi/validators';
import { createAdminClient } from '@/lib/supabase/server';

const TIER_ID = 'f0000000-0000-0000-0000-000000000001';
const PRICE_PAISE = 36500;
const INTERVAL_DAYS = 365;

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') ?? '';
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET ?? '';

  // A missing secret must never validate: HMAC with an empty key lets anyone who
  // knows the body forge a matching signature. Treat it as a server misconfig
  // (500 → Razorpay retries once fixed) rather than processing an unsigned payload.
  if (!secret) {
    console.error('[razorpay/webhook] RAZORPAY_WEBHOOK_SECRET is not set');
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 500 });
  }

  // Verify HMAC-SHA256 signature, constant-time to avoid a timing oracle.
  const expected = createHmac('sha256', secret).update(rawBody).digest();
  const provided = Buffer.from(signature, 'hex');
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  let event: { event: string; payload?: { payment?: { entity?: unknown } } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Bad JSON' }, { status: 400 });
  }

  // HR2: validate the payload shape we depend on (HMAC proves the sender, not the body).
  const parsed = razorpayPaymentEntitySchema.safeParse(event.payload?.payment?.entity);
  if (!parsed.success) return NextResponse.json({ ok: true }); // not a payment event we handle
  const payment = parsed.data;
  const eventId = payment.id;

  // Service-role client for the idempotency log (webhook_events is service-role
  // only) and the Sahayog Bazaar settlement RPCs. Membership business writes keep their
  // original (non-admin) client below — this slice does not change that path.
  const admin = await createAdminClient();

  // Idempotency — skip if already processed
  const { data: existing } = await admin
    .from('webhook_events')
    .select('status')
    .eq('provider', 'razorpay')
    .eq('event_id', eventId)
    .maybeSingle();
  if (existing?.status === 'processed') {
    return NextResponse.json({ ok: true, skipped: true });
  }

  // Log receipt (insert-or-ignore so the row exists before we process)
  await admin.from('webhook_events').upsert(
    {
      provider: 'razorpay',
      event_id: eventId,
      event_type: event.event,
      payload: rawBody,
      status: 'received',
    },
    { onConflict: 'provider,event_id', ignoreDuplicates: true },
  );

  // ── Sahayog Bazaar commerce orders (P3.9.5) ──────────────────────────────────
  if (payment.notes?.kind === 'sevashop') {
    if (!payment.order_id) {
      await markFailed(admin, eventId, 'Missing order_id on sevashop payment');
      return NextResponse.json({ ok: false });
    }

    const status =
      event.event === 'payment.captured'
        ? 'captured'
        : event.event === 'payment.failed'
          ? 'failed'
          : null;

    if (status) {
      const { error } = await admin.rpc('sevashop_record_payment', {
        p_razorpay_order_id: payment.order_id,
        p_razorpay_payment_id: eventId,
        p_status: status,
        p_method: payment.method ?? null,
        p_raw: payment,
      });
      if (error) {
        await markFailed(admin, eventId, error.message);
        return NextResponse.json({ ok: false });
      }
    }

    await markProcessed(admin, eventId);
    return NextResponse.json({ ok: true });
  }

  // ── Blueprint commerce orders (P3.12 Slice 6) ──────────────────────────
  if (payment.notes?.kind === 'blueprint') {
    if (!payment.order_id) {
      await markFailed(admin, eventId, 'Missing order_id on blueprint payment');
      return NextResponse.json({ ok: false });
    }

    const status =
      event.event === 'payment.captured'
        ? 'captured'
        : event.event === 'payment.failed'
          ? 'failed'
          : null;

    if (status) {
      // blueprint_record_payment marks the order paid, settles the 3-way split
      // record, and GRANTS the entitlement. Idempotent (paid is terminal).
      const { error } = await admin.rpc('blueprint_record_payment', {
        p_razorpay_order_id: payment.order_id,
        p_razorpay_payment_id: eventId,
        p_status: status,
        p_raw: payment,
      });
      if (error) {
        await markFailed(admin, eventId, error.message);
        return NextResponse.json({ ok: false });
      }
      // Mark processed ONLY for a handled terminal event. A non-terminal event
      // (e.g. payment.authorized) shares this payment.id, so leaving it 'received'
      // lets the later 'captured' event still be processed (not idempotency-skipped).
      await markProcessed(admin, eventId);
    }
    return NextResponse.json({ ok: true });
  }

  // ── Membership (P0 fix 23 Jun 2026) ─────────────────────────────────────
  // wallets / transactions / subscriptions are service-role-only under RLS, so
  // these writes MUST use the admin client — the prior anon client silently
  // failed RLS and created no subscription on a captured payment. Every write is
  // now error-checked and marks the webhook failed (→ Razorpay retries) instead
  // of swallowing the error.
  if (event.event === 'payment.captured') {
    const profileId = payment.notes?.profile_id;
    if (!profileId) {
      await markFailed(admin, eventId, 'Missing profile_id in notes');
      return NextResponse.json({ ok: false });
    }

    // Ensure wallet exists (one per profile)
    const { data: wallet, error: walletReadErr } = await admin
      .from('wallets')
      .select('id, balance_paise')
      .eq('profile_id', profileId)
      .maybeSingle();
    if (walletReadErr) {
      await markFailed(admin, eventId, `wallet read: ${walletReadErr.message}`);
      return NextResponse.json({ ok: false });
    }

    let walletId: string;
    let balanceBefore = 0;

    if (!wallet) {
      const { data: newWallet, error: walletInsErr } = await admin
        .from('wallets')
        .insert({ profile_id: profileId, balance_paise: 0, currency: 'INR' })
        .select('id, balance_paise')
        .single();
      if (walletInsErr || !newWallet) {
        await markFailed(admin, eventId, `wallet insert: ${walletInsErr?.message ?? 'no row'}`);
        return NextResponse.json({ ok: false });
      }
      walletId = newWallet.id as string;
    } else {
      walletId = wallet.id as string;
      balanceBefore = (wallet.balance_paise as number) ?? 0;
    }

    // Record transaction (membership_payment credit — balance unchanged; fee goes to platform)
    const balanceAfter = balanceBefore; // membership fee doesn't add wallet balance
    const { error: txnErr } = await admin.from('transactions').insert({
      wallet_id: walletId,
      kind: 'membership_payment',
      amount_paise: PRICE_PAISE,
      currency: 'INR',
      balance_after_paise: balanceAfter,
      reference_type: 'subscription',
      gateway_order_id: payment.order_id,
      gateway_payment_id: eventId,
      status: 'completed',
    });
    if (txnErr) {
      await markFailed(admin, eventId, `transaction: ${txnErr.message}`);
      return NextResponse.json({ ok: false });
    }

    // Create/renew subscription
    const now = new Date();
    const periodEnd = new Date(now.getTime() + INTERVAL_DAYS * 86_400_000);

    const { error: subErr } = await admin.from('subscriptions').upsert(
      {
        profile_id: profileId,
        tier_id: TIER_ID,
        status: 'active',
        current_period_start: now.toISOString(),
        current_period_end: periodEnd.toISOString(),
        gateway_subscription_id: eventId,
      },
      { onConflict: 'profile_id,tier_id' },
    );
    if (subErr) {
      await markFailed(admin, eventId, `subscription: ${subErr.message}`);
      return NextResponse.json({ ok: false });
    }

    await markProcessed(admin, eventId);
  }

  return NextResponse.json({ ok: true });
}

type Db = Awaited<ReturnType<typeof createAdminClient>>;

async function markProcessed(admin: Db, eventId: string) {
  await admin
    .from('webhook_events')
    .update({ status: 'processed', processed_at: new Date().toISOString() })
    .eq('provider', 'razorpay')
    .eq('event_id', eventId);
}

async function markFailed(admin: Db, eventId: string, message: string) {
  await admin
    .from('webhook_events')
    .update({ status: 'failed', error_message: message })
    .eq('provider', 'razorpay')
    .eq('event_id', eventId);
}
