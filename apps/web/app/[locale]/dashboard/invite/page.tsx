import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { createClient, createPublicClient } from '@/lib/supabase/server';
import { InvitePanel, type ReferralEntry } from './_components/InvitePanel';

export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Invite & Earn — SevaPremi',
  robots: { index: false, follow: false },
};

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export default async function DashboardInvitePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/${locale}/login?next=/${locale}/dashboard/invite`);
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('username, referral_code')
    .eq('id', user.id)
    .single();

  const username = (profile?.username as string | null) ?? '';
  const referralCode = (profile?.referral_code as string | null) ?? null;
  const inviteLink = referralCode
    ? `${BASE_URL}/${locale}/join?ref=${encodeURIComponent(referralCode)}`
    : null;

  // Points balance.
  const { data: latestLedger } = await supabase
    .from('points_ledger')
    .select('balance_after')
    .eq('profile_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const points = (latestLedger?.balance_after as number | null) ?? 0;

  // Referral rows (newest first).
  const { data: rows } = await supabase
    .from('affiliate_referrals')
    .select('status, clicked_at, signed_up_at, points_awarded, referred_profile_id')
    .eq('referrer_id', user.id)
    .order('clicked_at', { ascending: false });

  const all = rows ?? [];
  let clicks = 0;
  let joined = 0;
  let totalPoints = 0;
  for (const r of all) {
    clicks++;
    if (r.status === 'signed_up' || r.status === 'rewarded') joined++;
    totalPoints += (r.points_awarded as number | null) ?? 0;
  }

  // Timeline: who joined, when, points awarded (privacy-safe display name).
  const joinedRows = all.filter(
    (r) => (r.status === 'signed_up' || r.status === 'rewarded') && r.referred_profile_id,
  );
  const ids = joinedRows.map((r) => r.referred_profile_id as string);
  const nameMap = new Map<string, string>();
  if (ids.length > 0) {
    const pub = createPublicClient();
    const { data: profs } = await pub
      .from('profiles')
      .select('id, display_name, username')
      .in('id', ids);
    for (const p of profs ?? []) {
      nameMap.set(
        p.id as string,
        (p.display_name as string | null) ?? (p.username as string | null) ?? 'A new member',
      );
    }
  }

  const timeline: ReferralEntry[] = joinedRows.slice(0, 25).map((r) => ({
    name: nameMap.get(r.referred_profile_id as string) ?? 'A new member',
    when: r.signed_up_at
      ? new Date(r.signed_up_at as string).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '',
    points: (r.points_awarded as number | null) ?? 0,
  }));

  return (
    <InvitePanel
      inviteLink={inviteLink}
      username={username}
      points={points}
      clicks={clicks}
      joined={joined}
      totalPoints={totalPoints}
      timeline={timeline}
    />
  );
}
