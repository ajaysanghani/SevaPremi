'use server';

import { cookies } from 'next/headers';
import { createClient, createAdminClient } from '@/lib/supabase/server';

export type RecordClickResult = { ok: boolean; referrerName?: string };

export async function recordReferralClick(usernameRef: string): Promise<RecordClickResult> {
  if (!usernameRef || usernameRef.trim() === '') return { ok: false };

  // Look up the referrer by username (ref param is now the username)
  const admin = await createAdminClient();
  const { data: referrer } = await admin
    .from('profiles')
    .select('id, display_name, referral_code')
    .eq('username', usernameRef)
    .maybeSingle();

  if (!referrer) return { ok: false };

  const referralCode = (referrer.referral_code as string | null) ?? usernameRef;

  // Skip attribution if the visitor is already logged in
  const userClient = await createClient();
  const {
    data: { user },
  } = await userClient.auth.getUser();
  if (user) {
    return { ok: true, referrerName: referrer.display_name as string | undefined };
  }

  const cookieStore = await cookies();

  // Retrieve or create a session correlation token
  let sessionToken = cookieStore.get('sp_ref_session')?.value;
  if (!sessionToken) {
    sessionToken = crypto.randomUUID();
  }

  // Persist referral context in cookies (httpOnly, 7-day expiry)
  const cookieOpts = {
    httpOnly: true,
    sameSite: 'lax' as const,
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  };
  cookieStore.set('sp_ref', referralCode, cookieOpts);
  cookieStore.set('sp_ref_session', sessionToken, cookieOpts);

  // Insert a 'clicked' row only if none already exists for this session token
  const { data: existing } = await admin
    .from('affiliate_referrals')
    .select('id')
    .eq('referral_code', referralCode)
    .filter('metadata->>session_token', 'eq', sessionToken)
    .maybeSingle();

  if (!existing) {
    await admin.from('affiliate_referrals').insert({
      referrer_id: referrer.id as string,
      referral_code: referralCode,
      status: 'clicked',
      clicked_at: new Date().toISOString(),
      metadata: { session_token: sessionToken },
    });
  }

  return { ok: true, referrerName: referrer.display_name as string | undefined };
}
