/**
 * Server-only meter helpers — for Server Components (dashboard card, wall page)
 * and the auth/checkout callbacks. These DO use next/headers + Supabase; they
 * never run in the edge middleware.
 */
import 'server-only';
import { cookies } from 'next/headers';
import type { MeterTier } from '@sevapremi/validators';
import type { createClient } from '@/lib/supabase/server';
import {
  METER_COOKIE,
  TIER_COOKIE,
  type MeterState,
  istDateString,
  unpackMeter,
  unpackTier,
} from './cookie';

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Read today's meter tally from the sp_m cookie (RSC-safe). */
export async function readMeterState(): Promise<MeterState> {
  const store = await cookies();
  const today = istDateString();
  const state = await unpackMeter(store.get(METER_COOKIE)?.value);
  if (!state || state.d !== today) return { d: today, t: 0, c: {} };
  return state;
}

/** Read the viewer's tier hint + freshness from the sp_tier cookie. */
export async function readTier(): Promise<{ tier: MeterTier; ts: number | null }> {
  const store = await cookies();
  const state = await unpackTier(store.get(TIER_COOKIE)?.value);
  return { tier: state?.tier ?? 'guest', ts: state?.ts ?? null };
}

/**
 * Derive the viewer's tier from the database. Any active, unexpired
 * subscription → 'paid'; otherwise an authenticated user is 'registered'.
 * Guests never reach here (no session).
 */
export async function deriveTier(supabase: Supabase, userId: string): Promise<MeterTier> {
  const { data } = await supabase
    .from('subscriptions')
    .select('id')
    .eq('profile_id', userId)
    .eq('status', 'active')
    .gt('current_period_end', new Date().toISOString())
    .limit(1);
  return data && data.length > 0 ? 'paid' : 'registered';
}
