/**
 * P3.9.5 — Sahayog Bazaar prepaid checkout is OFF by default. It only turns on once
 * Razorpay test credentials are present in the environment. Flip by setting
 *   NEXT_PUBLIC_SEVASHOP_CHECKOUT=on
 * in Vercel (and locally) alongside RAZORPAY_KEY_ID / _KEY_SECRET / _WEBHOOK_SECRET.
 *
 * Readable on both server and client (NEXT_PUBLIC_*). Until enabled, the catalogue
 * and product pages render exactly as in P3.9.3 (read-only, no cart UI).
 */
export function isSahayogBazaarCheckoutEnabled(): boolean {
  return process.env.NEXT_PUBLIC_SEVASHOP_CHECKOUT === 'on';
}
