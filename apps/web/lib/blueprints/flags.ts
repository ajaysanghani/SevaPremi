/**
 * P3.12 Slice 6 — blueprint checkout is OFF by default. It turns on only when
 * Razorpay credentials are present and the flag is flipped:
 *   NEXT_PUBLIC_BLUEPRINT_CHECKOUT=on
 * in Vercel (and locally) alongside RAZORPAY_KEY_ID / _KEY_SECRET / _WEBHOOK_SECRET.
 *
 * Readable on both server and client (NEXT_PUBLIC_*). Until enabled, paid
 * blueprints render the free preview + a "coming soon" notice (no buy UI) — the
 * ADR 014 rollback path (disable the flag → revert to free behaviour).
 */
export function isBlueprintCheckoutEnabled(): boolean {
  return process.env.NEXT_PUBLIC_BLUEPRINT_CHECKOUT === 'on';
}
