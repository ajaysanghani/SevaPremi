'use server';

import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { deriveTier } from './server';
import { TIER_COOKIE, TIER_COOKIE_MAX_AGE, meterCookieOptions, packTier } from './cookie';

/**
 * Re-derive the viewer's tier and (re)write the signed sp_tier cookie.
 * Called from the auth callback, the membership-success page, and once per
 * session from the dashboard when the hint is stale (>24h) — the only places
 * with DB access. Guests get the cookie cleared.
 */
export async function refreshTierCookie(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const store = await cookies();

  if (!user) {
    store.delete(TIER_COOKIE);
    return;
  }

  const tier = await deriveTier(supabase, user.id);
  const value = await packTier({ tier, ts: Date.now() });
  store.set(TIER_COOKIE, value, meterCookieOptions(TIER_COOKIE_MAX_AGE));
}
