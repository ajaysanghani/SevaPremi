import { createPublicClient } from '@/lib/supabase/server';

export type ProblemCard = {
  id: string;
  slug: string;
  title: string;
  category: string;
  severity: number;
  localityName: string | null;
  coverImageUrl: string | null;
  coverImageAlt: string;
  likeCount: number;
  verifyCount: number;
  createdAt: string;
};

export type EventCard = {
  id: string;
  slug: string;
  title: string;
  localityName: string;
  localitySlug: string;
  startsAt: string;
  venue: string;
  rsvpCount: number;
  capacity: number | null;
};

export type StoryCard = {
  id: string;
  slug: string;
  title: string;
  storyKind: 'success' | 'failure' | 'interim';
  isFinal: boolean;
  localityName: string | null;
  createdAt: string;
};

type PublicClient = ReturnType<typeof createPublicClient>;

/** Batch-resolve locality display names for a set of locality ids. */
async function fetchLocalityNames(
  supabase: PublicClient,
  ids: (string | null)[],
): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => id !== null))];
  const map = new Map<string, string>();
  if (unique.length === 0) return map;
  const { data } = await supabase.from('localities').select('id, name').in('id', unique);
  for (const loc of data ?? []) {
    map.set(loc.id as string, loc.name as string);
  }
  return map;
}

async function fetchProblemCandidates(
  supabase: PublicClient,
  locale: string,
  limit = 30,
): Promise<ProblemCard[]> {
  // category/severity come from problem_details (denormalised). Cover images
  // are not yet in the data model — the card renders without a media block.
  const { data, error } = await supabase
    .from('content')
    .select(
      `
      id, slug, created_at, like_count, verify_count, locality_id,
      content_i18n ( locale, title ),
      problem_details!problem_details_content_id_fkey ( category, severity )
    `,
    )
    .eq('type', 'problem')
    .eq('visibility', 'public')
    .eq('moderation_state', 'visible')
    .is('deleted_at', null)
    .order('verify_count', { ascending: false })
    .order('like_count', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  const localityNames = await fetchLocalityNames(
    supabase,
    (data as any[]).map((r) => r.locality_id as string | null),
  );

  return (data as any[]).map((row) => {
    const allI18n: any[] = Array.isArray(row.content_i18n)
      ? row.content_i18n
      : row.content_i18n
        ? [row.content_i18n]
        : [];
    const i18n = allI18n.find((x) => x.locale === locale) ??
      allI18n.find((x) => x.locale === 'en') ??
      allI18n[0] ?? { title: '' };

    const detail = Array.isArray(row.problem_details)
      ? row.problem_details[0]
      : row.problem_details;

    return {
      id: row.id as string,
      slug: row.slug as string,
      title: (i18n.title as string) ?? '',
      category: (detail?.category as string | null) ?? 'other',
      severity: (detail?.severity as number | null) ?? 1,
      localityName: localityNames.get(row.locality_id as string) ?? null,
      coverImageUrl: null,
      coverImageAlt: '',
      likeCount: (row.like_count as number) ?? 0,
      verifyCount: (row.verify_count as number) ?? 0,
      createdAt: row.created_at as string,
    };
  });
}

async function fetchEventCandidates(supabase: PublicClient, limit = 30): Promise<EventCard[]> {
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from('events')
    .select('id, slug, title, starts_at, max_attendees, rsvp_count, locality_id')
    .eq('visibility', 'public')
    .eq('status', 'scheduled')
    .gte('starts_at', nowIso)
    .order('starts_at', { ascending: true })
    .limit(limit);

  if (error || !data) return [];

  const localityNameMap = await fetchLocalityNames(
    supabase,
    (data as any[]).map((r) => r.locality_id as string | null),
  );

  return (data as any[]).map((row) => ({
    id: row.id as string,
    slug: row.slug as string,
    title: row.title as string,
    localityName: (row.locality_id as string | null)
      ? (localityNameMap.get(row.locality_id as string) ?? '')
      : '',
    localitySlug: '',
    startsAt: row.starts_at as string,
    venue: '',
    rsvpCount: (row.rsvp_count as number) ?? 0,
    capacity: (row.max_attendees as number | null) ?? null,
  }));
}

async function fetchStoryCandidates(
  supabase: PublicClient,
  locale: string,
  limit = 30,
): Promise<StoryCard[]> {
  // Two separate queries avoids PostgREST FK-hint ambiguity on story_details
  // (which has two FKs pointing to content: content_id and problem_content_id).
  const { data: contentData, error: contentError } = await supabase
    .from('content')
    .select(`id, slug, created_at, locality_id, content_i18n ( locale, title )`)
    .eq('type', 'story')
    .eq('visibility', 'public')
    .eq('moderation_state', 'visible')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (contentError) {
    console.error('[home-carousels] stories content error', JSON.stringify(contentError));
    return [];
  }
  if (!contentData || contentData.length === 0) return [];

  const ids = (contentData as any[]).map((r) => r.id as string);

  const { data: detailsData, error: detailsError } = await supabase
    .from('story_details')
    .select('content_id, kind, is_final')
    .in('content_id', ids);

  if (detailsError) {
    console.error('[home-carousels] story_details error', JSON.stringify(detailsError));
    return [];
  }

  const detailsMap = new Map<string, { kind: string; is_final: boolean }>(
    ((detailsData ?? []) as any[]).map((d) => [d.content_id as string, d]),
  );

  const localityNames = await fetchLocalityNames(
    supabase,
    (contentData as any[]).map((r) => r.locality_id as string | null),
  );

  const cards: StoryCard[] = [];
  for (const row of contentData as any[]) {
    const detail = detailsMap.get(row.id as string);
    if (!detail) continue;

    const allI18n: any[] = Array.isArray(row.content_i18n)
      ? row.content_i18n
      : row.content_i18n
        ? [row.content_i18n]
        : [];
    const i18n = allI18n.find((x: any) => x.locale === locale) ??
      allI18n.find((x: any) => x.locale === 'en') ??
      allI18n[0] ?? { title: '' };

    cards.push({
      id: row.id as string,
      slug: row.slug as string,
      title: (i18n.title as string) ?? '',
      storyKind: (detail.kind as 'success' | 'failure' | 'interim') ?? 'interim',
      isFinal: (detail.is_final as boolean) ?? false,
      localityName: localityNames.get(row.locality_id as string) ?? null,
      createdAt: row.created_at as string,
    });
  }

  return cards;
}

export async function getHomeCarouselData(locale: string): Promise<{
  problems: ProblemCard[];
  events: EventCard[];
  stories: StoryCard[];
}> {
  try {
    const supabase = createPublicClient();
    const [problems, events, stories] = await Promise.all([
      fetchProblemCandidates(supabase, locale),
      fetchEventCandidates(supabase),
      fetchStoryCandidates(supabase, locale),
    ]);
    return { problems, events, stories };
  } catch (err) {
    console.error('[home-carousels] fetch failed', err);
    return {
      problems: [],
      events: [],
      stories: [],
    };
  }
}
