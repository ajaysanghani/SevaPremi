import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import {
  PERSONA_KEYS,
  SEEKING_KINDS,
  SEEKING_KIND_LABELS,
  type SeekingKind,
} from '@sevapremi/validators';
import { createPublicClient } from '@/lib/supabase/server';
import { Link } from '@/i18n/routing';
import { EntityListShell } from '@/components/entity';
import { EntityMiniCard, type MemberCardData } from '@sevapremi/ui';
import type { FilterGroup } from '@/components/filter-rail';
import { getAnonymousDisplayName } from '@/lib/people/anonymize';

function nameInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return (parts[0]?.[0] ?? '?').toUpperCase();
  return ((parts[0]?.[0] ?? '') + (parts[parts.length - 1]?.[0] ?? '')).toUpperCase();
}

export const revalidate = 3600;
export const personas = PERSONA_KEYS;

const PAGE_SIZE = 24;
const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

type PageParams = { locale: string };
type SearchParams = { persona?: string; locality?: string; seeking?: string; page?: string };

// Only a known seeking kind activates the filter — anything else is ignored.
function parseSeekingParam(seeking: string | undefined): string {
  const trimmed = (seeking ?? '').trim();
  return (SEEKING_KINDS as readonly string[]).includes(trimmed) ? trimmed : '';
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { persona, locality, seeking } = await searchParams;
  const t = await getTranslations({ locale, namespace: 'members' });

  const activePersona = (persona ?? '').trim();
  const activeLocality = (locality ?? '').trim();
  const activeSeeking = parseSeekingParam(seeking);

  const base = `/${locale}/members`;
  const filterParts = [
    ...(activePersona ? [`persona=${encodeURIComponent(activePersona)}`] : []),
    ...(activeLocality ? [`locality=${encodeURIComponent(activeLocality)}`] : []),
    ...(activeSeeking ? [`seeking=${encodeURIComponent(activeSeeking)}`] : []),
  ];
  const canonical = filterParts.length > 0 ? `${base}?${filterParts.join('&')}` : base;

  return {
    title: t('meta.title'),
    description: t('meta.description'),
    alternates: {
      canonical,
      languages: {
        'en-IN': canonical.replace(`/${locale}/`, '/en/'),
      },
    },
    openGraph: {
      title: t('meta.title'),
      description: t('meta.description'),
      url: `${BASE_URL}${canonical}`,
      type: 'website',
      locale,
    },
    twitter: {
      card: 'summary',
      title: t('meta.title'),
      description: t('meta.description'),
    },
  };
}

export default async function MembersPage({
  params,
  searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { persona, locality: localitySlug, seeking, page: pageStr } = await searchParams;

  const t = await getTranslations({ locale, namespace: 'members' });
  const page = Math.max(1, parseInt(pageStr ?? '1', 10));
  const offset = (page - 1) * PAGE_SIZE;
  const activePersona = (persona ?? '').trim();
  const activeLocalitySlug = (localitySlug ?? '').trim();
  const activeSeeking = parseSeekingParam(seeking);

  const publicClient = createPublicClient();

  // Persona defs + all localities for the filter rail — parallel.
  const [personaDefsRes, localitiesRes] = await Promise.all([
    publicClient
      .from('persona_definitions')
      .select('slug, label')
      .eq('applies_to', 'individual')
      .eq('is_active', true)
      .order('sort_order'),
    publicClient.from('localities').select('id, name, slug').order('name').limit(200),
  ]);
  const personaDefs = personaDefsRes.data ?? [];
  const allLocalities = localitiesRes.data ?? [];

  // Resolve active locality slug → row (for ID lookup).
  const activeLocality = activeLocalitySlug
    ? ((allLocalities.find((l) => (l.slug as string) === activeLocalitySlug) ?? null) as {
        id: string;
        name: string;
        slug: string;
      } | null)
    : null;

  // Build both queries from the same filter conditions.
  // Using two separate query chains so each can have its own select/range.
  let countQuery = publicClient
    .from('members_directory')
    .select('id', { count: 'exact', head: true });
  let dataQuery = publicClient
    .from('members_directory')
    .select('id, username, display_name, avatar_url, personas, primary_locality_id')
    .order('created_at', { ascending: false });

  if (activePersona) {
    countQuery = countQuery.contains('personas', [activePersona]);
    dataQuery = dataQuery.contains('personas', [activePersona]);
  }
  if (activeLocality) {
    countQuery = countQuery.eq('primary_locality_id', activeLocality.id);
    dataQuery = dataQuery.eq('primary_locality_id', activeLocality.id);
  }

  // Seeking filter (Slice G, ADR 019): members with a public+active ask of
  // this kind, intersected with the searchable directory view — so a member
  // with privacy_searchable=false never surfaces here even with a public ask.
  // RLS already limits anon reads to public+active; the explicit filters also
  // keep the query on the partial discovery index.
  let seekingDescriptionMap = new Map<string, string>();
  let seekingProfileIds: string[] | null = null;
  if (activeSeeking) {
    const { data: askRows } = await publicClient
      .from('member_opportunities')
      .select('profile_id, description')
      .eq('seeking_kind', activeSeeking)
      .eq('visibility', 'public')
      .eq('status', 'active')
      // 200 keeps the .in() querystring below gateway URL limits; beyond that
      // this filter needs a join/RPC, not a bigger cap.
      .order('created_at', { ascending: false })
      .limit(200);
    const asks = (askRows ?? []) as { profile_id: string; description: string }[];
    seekingProfileIds = asks.map((r) => r.profile_id);
    seekingDescriptionMap = new Map(asks.map((r) => [r.profile_id, r.description]));
  }
  if (seekingProfileIds && seekingProfileIds.length > 0) {
    countQuery = countQuery.in('id', seekingProfileIds);
    dataQuery = dataQuery.in('id', seekingProfileIds);
  }

  type DirectoryRow = {
    id: string;
    username: string | null;
    display_name: string | null;
    avatar_url: string | null;
    personas: string[] | null;
    primary_locality_id: string | null;
  };

  // Count + page in parallel. An active seeking filter with zero asks
  // short-circuits — no directory row can match.
  const emptyBySeeking = seekingProfileIds !== null && seekingProfileIds.length === 0;
  let totalCount = 0;
  let safeMembers: DirectoryRow[] = [];
  if (!emptyBySeeking) {
    const [countRes, membersRes] = await Promise.all([
      countQuery,
      dataQuery.range(offset, offset + PAGE_SIZE - 1),
    ]);
    totalCount = countRes.count ?? 0;
    safeMembers = (membersRes.data ?? []) as unknown as DirectoryRow[];
  }
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  // Fetch locality names for the current page.
  const localityIds = [
    ...new Set(
      safeMembers
        .map((p) => p.primary_locality_id as string | null)
        .filter((id): id is string => id !== null),
    ),
  ];
  const localityNamesRes =
    localityIds.length > 0
      ? await publicClient.from('localities').select('id, name').in('id', localityIds)
      : { data: [] };

  const localityNameMap = new Map<string, string>(
    ((localityNamesRes.data as Array<{ id: string; name: string }> | null) ?? []).map((l) => [
      l.id,
      l.name,
    ]),
  );

  const personaLabelMap = new Map(personaDefs.map((d) => [d.slug as string, d.label as string]));

  const members: MemberCardData[] = safeMembers.map((p) => {
    const displayName =
      (p.display_name as string | null) ??
      (p.username as string | null) ??
      getAnonymousDisplayName(p.id as string);
    const personaSlugs = (p.personas as string[] | null) ?? [];
    const primaryPersona =
      personaSlugs.length > 0
        ? (personaLabelMap.get(personaSlugs[0] as string) ?? personaSlugs[0] ?? null)
        : null;
    return {
      id: p.id as string,
      slug: p.username as string,
      displayName,
      initials: nameInitials(displayName),
      primaryPersona,
      localityName: localityNameMap.get(p.primary_locality_id as string) ?? null,
    };
  });

  const activePersonaLabel = activePersona
    ? (personaLabelMap.get(activePersona) ?? activePersona)
    : undefined;
  const activeSeekingLabel = activeSeeking
    ? SEEKING_KIND_LABELS[activeSeeking as SeekingKind]
    : undefined;

  const personaGroup: FilterGroup = {
    id: 'persona',
    label: t('filter.persona'),
    mode: 'single',
    queryKey: 'persona',
    options: personaDefs.map((d) => ({ slug: d.slug as string, label: d.label as string })),
    active: activePersona || undefined,
    allLabel: t('filter.all'),
  };

  const localityGroup: FilterGroup = {
    id: 'locality',
    label: 'Locality',
    mode: 'single',
    queryKey: 'locality',
    options: allLocalities.map((l) => ({ slug: l.slug as string, label: l.name as string })),
    active: activeLocalitySlug || undefined,
    allLabel: 'All localities',
  };

  const seekingGroup: FilterGroup = {
    id: 'seeking',
    label: 'Seeking',
    mode: 'single',
    queryKey: 'seeking',
    options: SEEKING_KINDS.map((k) => ({ slug: k, label: SEEKING_KIND_LABELS[k] })),
    active: activeSeeking || undefined,
    allLabel: 'Anyone',
  };

  // Build filter-preserving page URLs.
  function buildPageUrl(targetPage: number): string {
    const parts: string[] = [];
    if (activePersona) parts.push(`persona=${encodeURIComponent(activePersona)}`);
    if (activeLocalitySlug) parts.push(`locality=${encodeURIComponent(activeLocalitySlug)}`);
    if (activeSeeking) parts.push(`seeking=${encodeURIComponent(activeSeeking)}`);
    if (targetPage > 1) parts.push(`page=${targetPage}`);
    return parts.length ? `/members?${parts.join('&')}` : '/members';
  }

  const appUrl = BASE_URL;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: t('meta.title'),
    numberOfItems: totalCount,
    itemListElement: members.slice(0, 10).map((m, i) => ({
      '@type': 'ListItem',
      position: i + 1 + offset,
      name: m.displayName,
      url: `${appUrl}/${locale}/u/${m.slug}`,
    })),
  };

  const paginationFooter =
    totalPages > 1 ? (
      <nav
        aria-label="Members directory pagination"
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <p className="text-ink-muted text-sm">
          {totalCount.toLocaleString('en-IN')} members · Page {page} of {totalPages}
        </p>
        <div className="flex gap-2">
          {page > 1 ? (
            <Link
              href={buildPageUrl(page - 1) as never}
              className="border-border hover:bg-surface-sunken inline-flex min-h-[44px] items-center rounded-full border px-4 py-2 text-sm"
              aria-label="Go to previous page"
            >
              Previous
            </Link>
          ) : (
            <span
              className="border-border inline-flex min-h-[44px] cursor-not-allowed items-center rounded-full border px-4 py-2 text-sm opacity-40"
              aria-disabled="true"
            >
              Previous
            </span>
          )}
          {page < totalPages ? (
            <Link
              href={buildPageUrl(page + 1) as never}
              className="border-border hover:bg-surface-sunken inline-flex min-h-[44px] items-center rounded-full border px-4 py-2 text-sm"
              aria-label="Go to next page"
            >
              Next
            </Link>
          ) : (
            <span
              className="border-border inline-flex min-h-[44px] cursor-not-allowed items-center rounded-full border px-4 py-2 text-sm opacity-40"
              aria-disabled="true"
            >
              Next
            </span>
          )}
        </div>
      </nav>
    ) : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <EntityListShell
        hero={
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('meta.title')}</h1>
            <p className="text-ink-muted mt-1 text-sm">{t('meta.description')}</p>
            {(activePersonaLabel ?? activeLocality ?? activeSeekingLabel) && (
              <p className="text-ink-muted mt-2 text-sm">
                {totalCount.toLocaleString('en-IN')} result
                {totalCount === 1 ? '' : 's'}
                {activePersonaLabel ? ` · ${activePersonaLabel}` : ''}
                {activeLocality ? ` · ${activeLocality.name}` : ''}
                {activeSeekingLabel ? ` · Seeking: ${activeSeekingLabel}` : ''}
              </p>
            )}
          </div>
        }
        filters={{
          basePath: '/members',
          preserveParams: {
            persona: activePersona || undefined,
            locality: activeLocalitySlug || undefined,
            seeking: activeSeeking || undefined,
          },
          groups: [personaGroup, localityGroup, seekingGroup],
          ariaLabel: 'Members filters',
          heading: 'Filters',
          mobileSummary: 'Filters',
        }}
        isEmpty={members.length === 0}
        emptyState={
          <div className="py-8 text-center">
            <p className="text-ink-muted text-sm">
              {activeSeekingLabel
                ? `No members seeking ${activeSeekingLabel} yet.`
                : activePersonaLabel
                  ? t('empty.persona', { persona: activePersonaLabel })
                  : t('empty.default')}
            </p>
            <Link
              href="/join"
              className="bg-brand-700 hover:bg-brand-800 mt-4 inline-flex min-h-[44px] items-center rounded-full px-5 py-2.5 text-sm font-semibold text-white"
            >
              {t('viewAll')}
            </Link>
          </div>
        }
        footer={paginationFooter}
      >
        {members.map((m) => {
          const ask = activeSeeking ? seekingDescriptionMap.get(m.id) : undefined;
          return (
            <div key={m.id}>
              <EntityMiniCard variant="member" href={`/${locale}/u/${m.slug}`} data={m} />
              {ask && (
                <p className="text-ink-muted mt-1.5 line-clamp-2 text-xs leading-snug">
                  &ldquo;{ask}&rdquo;
                </p>
              )}
            </div>
          );
        })}
      </EntityListShell>
    </>
  );
}
