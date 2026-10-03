import type { SupabaseClient } from '@supabase/supabase-js';

export type PublicContributionStats = {
  problemsReported: number;
  ideasShared: number;
  blueprintsAuthored: number;
  storiesTold: number;
  circlesJoined: number;
};

export type OwnerContributionStats = {
  sevaHoursVerified: number;
  causesSupported: number;
  donatedPaise: number;
};

type HoursRow = { hours_earned: number | string; status: string };
type DonationRow = { ngo_stakeholder_id: string; amount_paise: number | null; status: string };

// numeric(8,2) arrives as a string over PostgREST.
export function sumVerifiedHours(rows: HoursRow[]): number {
  const total = rows
    .filter((r) => r.status === 'verified' || r.status === 'redeemed')
    .reduce((sum, r) => sum + Number(r.hours_earned), 0);
  return Math.round(total * 100) / 100;
}

export function summarizeDonations(rows: DonationRow[]): {
  causesSupported: number;
  donatedPaise: number;
} {
  const confirmed = rows.filter((r) => r.status === 'confirmed');
  return {
    causesSupported: new Set(confirmed.map((r) => r.ngo_stakeholder_id)).size,
    donatedPaise: confirmed.reduce((sum, r) => sum + (r.amount_paise ?? 0), 0),
  };
}

export function formatRupees(paise: number): string {
  return `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
}

export function hasAnyPublicContribution(stats: PublicContributionStats): boolean {
  return Object.values(stats).some((n) => n > 0);
}

async function countAuthoredContent(
  client: SupabaseClient,
  profileId: string,
  type: string,
): Promise<number> {
  const { count } = await client
    .from('content')
    .select('id', { count: 'exact', head: true })
    .eq('author_id', profileId)
    .eq('type', type)
    .eq('visibility', 'public')
    .eq('moderation_state', 'visible')
    .is('deleted_at', null);
  return count ?? 0;
}

// Published-and-visible work only — safe to render to any viewer.
export async function getPublicContributionStats(
  client: SupabaseClient,
  profileId: string,
): Promise<PublicContributionStats> {
  const [problemsReported, ideasShared, blueprintsAuthored, storiesTold, circlesRes] =
    await Promise.all([
      countAuthoredContent(client, profileId, 'problem'),
      countAuthoredContent(client, profileId, 'idea'),
      countAuthoredContent(client, profileId, 'solution_blueprint'),
      countAuthoredContent(client, profileId, 'story'),
      client
        .from('action_circle_members')
        .select('circle_id', { count: 'exact', head: true })
        .eq('profile_id', profileId),
    ]);

  return {
    problemsReported,
    ideasShared,
    blueprintsAuthored,
    storiesTold,
    circlesJoined: circlesRes.count ?? 0,
  };
}

export type PublicWorkItem = {
  id: string;
  type: 'problem' | 'solution_blueprint' | 'story';
  slug: string;
  title: string;
  createdAt: string;
};

export const WORK_TYPE_LABELS: Record<PublicWorkItem['type'], string> = {
  problem: 'Problem',
  solution_blueprint: 'Blueprint',
  story: 'Story',
};

export function workHref(type: PublicWorkItem['type'], slug: string): string {
  switch (type) {
    case 'problem':
      return `/problems/${slug}`;
    case 'solution_blueprint':
      return `/solution-blueprints/${slug}`;
    case 'story':
      return `/stories/${slug}`;
  }
}

// Ideas stay count-only: they have no standalone public route (they live as a
// tab on their parent problem).
export async function getRecentPublicWork(
  client: SupabaseClient,
  profileId: string,
  limit = 6,
): Promise<PublicWorkItem[]> {
  const { data } = await client
    .from('content')
    .select('id, type, slug, created_at, content_i18n(locale, title)')
    .eq('author_id', profileId)
    .in('type', ['problem', 'solution_blueprint', 'story'])
    .eq('visibility', 'public')
    .eq('moderation_state', 'visible')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(limit);

  return (data ?? []).flatMap((row) => {
    const i18n = (row.content_i18n ?? []) as { locale: string; title: string | null }[];
    const title = (i18n.find((t) => t.locale === 'en') ?? i18n[0])?.title;
    if (!title || !row.slug) return [];
    return [
      {
        id: row.id as string,
        type: row.type as PublicWorkItem['type'],
        slug: row.slug as string,
        title,
        createdAt: row.created_at as string,
      },
    ];
  });
}

// seva_hours_ledger and donation_referrals are owner-read under RLS, so this
// only returns data for the signed-in member's own profile. Amounts stay on
// the owner's dashboard — never rendered on the public profile.
export async function getOwnerContributionStats(
  client: SupabaseClient,
  profileId: string,
): Promise<OwnerContributionStats> {
  const [hoursRes, donationsRes] = await Promise.all([
    client.from('seva_hours_ledger').select('hours_earned, status').eq('profile_id', profileId),
    client
      .from('donation_referrals')
      .select('ngo_stakeholder_id, amount_paise, status')
      .eq('referrer_id', profileId),
  ]);

  const { causesSupported, donatedPaise } = summarizeDonations(
    (donationsRes.data ?? []) as DonationRow[],
  );
  return {
    sevaHoursVerified: sumVerifiedHours((hoursRes.data ?? []) as HoursRow[]),
    causesSupported,
    donatedPaise,
  };
}
