import { NextResponse, type NextRequest } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { deriveTier } from '@/lib/meter/server';
import { TIER_COOKIE, TIER_COOKIE_MAX_AGE, meterCookieOptions, packTier } from '@/lib/meter/cookie';

// TODO: read from system_config 'invite.accept.points' once super-admin
//       settings panel ships (backlog: docs/backlog/super-admin-settings.md)
const REFERRAL_POINTS = 10;

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/';

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Attempt referral attribution — best-effort, never blocks the redirect
      const spRef = request.cookies.get('sp_ref')?.value;
      const spRefSession = request.cookies.get('sp_ref_session')?.value;
      const response = NextResponse.redirect(`${origin}${next}`);

      // Stamp the metering tier hint so middleware applies the right limits.
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const tier = await deriveTier(supabase, user.id);
          const value = await packTier({ tier, ts: Date.now() });
          response.cookies.set(TIER_COOKIE, value, meterCookieOptions(TIER_COOKIE_MAX_AGE));
        }
      } catch {
        // Tier hint is best-effort; never block the auth redirect.
      }

      if (spRef && spRefSession) {
        try {
          await attributeReferral(supabase, spRef, spRefSession);
        } catch {
          // Attribution failures are non-fatal
        }
        // Clear referral cookies from the response
        response.cookies.delete('sp_ref');
        response.cookies.delete('sp_ref_session');
      }

      return response;
    }
  }

  return NextResponse.redirect(`${origin}/join?error=auth`);
}

async function attributeReferral(
  supabase: Awaited<ReturnType<typeof createClient>>,
  referralCode: string,
  sessionToken: string,
) {
  // Get the newly authenticated user
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const admin = await createAdminClient();

  // Find the matching 'clicked' row for this session
  const { data: referral } = await admin
    .from('affiliate_referrals')
    .select('id, referrer_id, points_ledger_id')
    .eq('referral_code', referralCode)
    .eq('status', 'clicked')
    .filter('metadata->>session_token', 'eq', sessionToken)
    .is('referred_profile_id', null)
    .maybeSingle();

  if (!referral) return;
  // Idempotency guard — points already awarded
  if (referral.points_ledger_id) return;

  const referrerId = referral.referrer_id as string;
  const referralId = referral.id as string;

  // Mark as signed_up
  await admin
    .from('affiliate_referrals')
    .update({
      referred_profile_id: user.id,
      signed_up_at: new Date().toISOString(),
      status: 'signed_up',
      updated_at: new Date().toISOString(),
    })
    .eq('id', referralId);

  // Compute current points balance for the referrer
  const { data: latestEntry } = await admin
    .from('points_ledger')
    .select('balance_after')
    .eq('profile_id', referrerId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const currentBalance = (latestEntry?.balance_after as number | null) ?? 0;
  const balanceAfter = currentBalance + REFERRAL_POINTS;

  // Award points to the referrer
  const { data: ledgerRow } = await admin
    .from('points_ledger')
    .insert({
      profile_id: referrerId,
      delta: REFERRAL_POINTS,
      balance_after: balanceAfter,
      reason: 'referral_accepted',
      source_type: 'affiliate',
      source_id: referralId,
    })
    .select('id')
    .single();

  if (!ledgerRow) return;

  // Mark as rewarded
  await admin
    .from('affiliate_referrals')
    .update({
      status: 'rewarded',
      points_awarded: REFERRAL_POINTS,
      points_ledger_id: ledgerRow.id as string,
      updated_at: new Date().toISOString(),
    })
    .eq('id', referralId);
}
