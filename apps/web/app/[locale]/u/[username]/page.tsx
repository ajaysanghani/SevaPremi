import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { ArrowLeft, Lock, MapPin } from 'lucide-react';
import { PERSONA_KEYS, SEEKING_KINDS, type PurposeSectionKey } from '@sevapremi/validators';
import {
  HelpAnchor,
  SectionHeader,
  Chip,
  EmptyStateCoach,
  StickyActionBar,
  EntityMiniCard,
  ProfileStrengthMeter,
  buttonVariants,
  cn,
} from '@sevapremi/ui';
import type { CircleCardData, EventCardData } from '@sevapremi/ui';
import { createClient, createPublicClient } from '@/lib/supabase/server';
import { Link } from '@/i18n/routing';
import {
  getCachedPersonaDefinitions,
  getCachedCategoryOptions,
  getCachedLocalityOptions,
} from '@/lib/cache';
import { getCtas } from '@/lib/cta/registry';
import {
  getPublicContributionStats,
  getRecentPublicWork,
  hasAnyPublicContribution,
  WORK_TYPE_LABELS,
  workHref,
} from '@/lib/profile/contribution-stats';
import { ViewAsToggle } from './_components/ViewAsToggle';
import { ProfileSectionRail, type ProfileRailSection } from './_components/ProfileSectionRail';
import { buildPersonJsonLd, jsonLdScript } from '@/lib/seo/person-jsonld';
import {
  parsePurposeData,
  purposeSectionHasContent,
  purposeSectionVisibleToVisitors,
} from '@/lib/profile/purpose';
import { CopyButton } from '@/components/CopyButton';
import { FollowButton } from './_components/FollowButton';
import { InlineProfileEditor } from './_components/InlineProfileEditor';
import { InterestSection } from './_components/InterestSection';
import { SaveShareButtons } from './_components/SaveShareButtons';
import { ProfileComments } from './_components/ProfileComments';
import { PurposeSectionCard } from './_components/PurposeSectionCard';
import { PurposeSectionBody } from './_components/PurposeSectionBody';
import { PurposeInspirationsCard } from './_components/PurposeInspirationsCard';
import {
  PurposeInspirationsBody,
  type InspirationPerson,
} from './_components/PurposeInspirationsBody';
import { PurposeRevealProvider } from './_components/PurposeRevealContext';
import { PurposeSectionGate } from './_components/PurposeSectionGate';
import { OpportunitiesCard } from './_components/OpportunitiesCard';
import { OpportunitiesBody, type OpportunityItem } from './_components/OpportunitiesBody';
import { PortfolioCard } from './_components/PortfolioCard';
import { PortfolioBody, type PortfolioItem } from './_components/PortfolioBody';
import {
  AddMoreSectionsSheet,
  type AddMoreSectionOption,
} from './_components/AddMoreSectionsSheet';
import {
  PURPOSE_SECTION_IDENTITY,
  PURPOSE_SECTION_LEARNING,
  PURPOSE_SECTION_VALUES,
  PURPOSE_SECTION_INSPIRATIONS,
  PURPOSE_SECTION_NATURE,
  PURPOSE_SECTION_LIFESTYLE,
  PURPOSE_SECTION_WISHLIST,
  PURPOSE_SECTION_COMMUNITIES_EXTRAS,
  type PurposeSectionConfig,
} from './_components/purpose-config';

export const personas = PERSONA_KEYS;
// Public-shell ISR (300s). Signed-in tiers render per-viewer; the anon teaser
// benefits from the cache.
export const revalidate = 300;

type PageParams = { locale: string; username: string };
type PageSearchParams = { view?: string };

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function nameInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

// ---------------------------------------------------------------------------
// Skeleton shown while below-fold sections stream in.
// ---------------------------------------------------------------------------

function SectionSkeleton() {
  return (
    <div className="animate-pulse space-y-2" aria-hidden="true">
      <div className="bg-surface-sunken h-3 w-28 rounded" />
      <div className="flex gap-2">
        <div className="bg-surface-sunken h-7 w-24 rounded-full" />
        <div className="bg-surface-sunken h-7 w-20 rounded-full" />
        <div className="bg-surface-sunken h-7 w-28 rounded-full" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Below-fold async server components — each fetches its own data so they
// stream independently and don't block the above-fold render.
// ---------------------------------------------------------------------------

async function ProfileCirclesSection({
  profileId,
  isOwner,
  localityName,
}: {
  profileId: string;
  isOwner: boolean;
  localityName: string | null;
}) {
  const publicClient = createPublicClient();

  const { data: circleMemberRows } = await publicClient
    .from('action_circle_members')
    .select('circle_id')
    .eq('profile_id', profileId);

  const circleIds = (circleMemberRows ?? []).map((r) => r.circle_id as string);

  if (circleIds.length === 0) {
    if (isOwner) {
      return (
        <EmptyStateCoach
          message="You're not in any Action Circle yet — circles are where problems get solved."
          ctaHref="/action-circles"
          ctaLabel={`Find one near ${localityName ?? 'you'}`}
          ctaVariant="outline"
        />
      );
    }
    return null;
  }

  const [circlesRaw, memberCountsRaw] = await Promise.all([
    publicClient
      .from('action_circles')
      .select('id, slug, name, entity_status')
      .in('id', circleIds)
      .eq('visibility', 'public')
      .is('deleted_at', null),
    publicClient.from('action_circle_members').select('circle_id').in('circle_id', circleIds),
  ]);

  const visibleCircles = circlesRaw.data ?? [];
  if (visibleCircles.length === 0) {
    if (isOwner) {
      return (
        <EmptyStateCoach
          message="You're not in any public Action Circle yet."
          ctaHref="/action-circles"
          ctaLabel="Browse Action Circles"
          ctaVariant="outline"
        />
      );
    }
    return null;
  }

  const memberCountMap = new Map<string, number>();
  for (const row of memberCountsRaw.data ?? []) {
    const cid = row.circle_id as string;
    memberCountMap.set(cid, (memberCountMap.get(cid) ?? 0) + 1);
  }

  const circles: CircleCardData[] = visibleCircles.map((c) => ({
    id: c.id as string,
    slug: c.slug as string,
    name: c.name as string,
    status: (c.entity_status as string | null) ?? 'active',
    memberCount: memberCountMap.get(c.id as string) ?? 1,
    changeleaderCount: 0,
  }));

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {circles.map((c) => (
        <EntityMiniCard key={c.id} variant="circle" href={`/action-circles/${c.slug}`} data={c} />
      ))}
    </div>
  );
}

// Public counts only — seva hours and donation amounts are owner-read under
// RLS and render solely on the owner's /dashboard/contributions.
async function ProfileContributionSection({
  profileId,
  isOwner,
}: {
  profileId: string;
  isOwner: boolean;
}) {
  const publicClient = createPublicClient();
  const [stats, recentWork] = await Promise.all([
    getPublicContributionStats(publicClient, profileId),
    getRecentPublicWork(publicClient, profileId),
  ]);

  if (!hasAnyPublicContribution(stats)) {
    if (isOwner) {
      return (
        <section aria-labelledby="contribution-heading" className="scroll-mt-28">
          <SectionHeader title="Contribution" headingId="contribution-heading" />
          <EmptyStateCoach
            message="Your contributions will show here once you report a problem, share an idea, or join a circle."
            ctaHref="/problems/new"
            ctaLabel="Report a problem"
            ctaVariant="outline"
          />
        </section>
      );
    }
    return null;
  }

  const tiles = [
    { value: stats.problemsReported, label: 'problems reported' },
    { value: stats.ideasShared, label: 'ideas shared' },
    { value: stats.blueprintsAuthored, label: 'blueprints authored' },
    { value: stats.storiesTold, label: 'stories told' },
    { value: stats.circlesJoined, label: 'circles joined' },
  ].filter((tile) => tile.value > 0);

  return (
    <section aria-labelledby="contribution-heading" className="scroll-mt-28">
      <SectionHeader title="Contribution" headingId="contribution-heading" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((tile) => (
          <div key={tile.label} className="bg-surface-sunken rounded-xl px-4 py-3">
            <p className="text-brand-700 text-2xl font-semibold tabular-nums tracking-tight">
              {tile.value.toLocaleString('en-IN')}
            </p>
            <p className="text-ink-muted text-xs leading-snug">{tile.label}</p>
          </div>
        ))}
      </div>
      {recentWork.length > 0 && (
        <div className="mt-5">
          <h3 className="text-ink-muted mb-3 text-sm font-semibold">Recent work</h3>
          <ul className="space-y-2">
            {recentWork.map((item) => (
              <li key={item.id}>
                <Link
                  href={workHref(item.type, item.slug)}
                  className="bg-surface-raised hover:bg-surface-sunken flex min-h-[44px] items-center gap-3 rounded-2xl px-4 py-3 ring-1 ring-black/5"
                >
                  <Chip tone="label">{WORK_TYPE_LABELS[item.type]}</Chip>
                  <span className="text-ink min-w-0 truncate text-sm font-medium">
                    {item.title}
                  </span>
                  <span className="text-ink-muted ml-auto shrink-0 text-xs">
                    {new Date(item.createdAt).toLocaleDateString('en-IN', {
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

async function ProfileLocalCirclesSection({
  profileId,
  isOwner,
}: {
  profileId: string;
  isOwner: boolean;
}) {
  const publicClient = createPublicClient();

  const { data: memberRows } = await publicClient
    .from('local_circle_members')
    .select('circle_id')
    .eq('profile_id', profileId)
    .is('left_at', null);

  const circleIds = [...new Set((memberRows ?? []).map((r) => r.circle_id as string))];

  const { data: circlesRaw } = circleIds.length
    ? await publicClient
        .from('local_circles')
        .select('id, slug, name, member_count')
        .in('id', circleIds)
        .eq('is_active', true)
    : { data: [] as { id: string; slug: string; name: string; member_count: number | null }[] };

  const circles = circlesRaw ?? [];

  if (circles.length === 0) {
    if (isOwner) {
      return (
        <EmptyStateCoach
          message="You're not in a Local Circle yet — ₹365 a year connects you to neighbours who act."
          ctaHref="/local-circles"
          ctaLabel="Find your Local Circle"
          ctaVariant="outline"
        />
      );
    }
    return null;
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {circles.map((c) => (
        <EntityMiniCard
          key={c.id as string}
          variant="circle"
          href={`/local-circles/${c.slug as string}`}
          data={{
            id: c.id as string,
            slug: c.slug as string,
            name: c.name as string,
            status: 'active',
            memberCount: (c.member_count as number | null) ?? 1,
            changeleaderCount: 0,
          }}
        />
      ))}
    </div>
  );
}

async function ProfileEventsSection({
  profileId,
  isOwner,
}: {
  profileId: string;
  isOwner: boolean;
}) {
  const publicClient = createPublicClient();

  const { data: hostedRaw } = await publicClient
    .from('events')
    .select('id, slug, title, starts_at')
    .eq('host_id', profileId)
    .eq('visibility', 'public')
    .order('starts_at', { ascending: false })
    .limit(10);

  const hostedEvents: EventCardData[] = (hostedRaw ?? []).map((e) => ({
    id: e.id as string,
    slug: e.slug as string,
    name: e.title as string,
    startsAt: e.starts_at as string,
    localityName: null,
    format: null,
  }));

  if (hostedEvents.length === 0) {
    if (isOwner) {
      return (
        <EmptyStateCoach
          message="You haven't organized a Sneh Milan yet — milans are how neighbours meet and move."
          ctaHref="/sneh-milan/new"
          ctaLabel="Organize a Sneh Milan"
          ctaVariant="outline"
        />
      );
    }
    return null;
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {hostedEvents.map((e) => (
        <EntityMiniCard key={e.id} variant="event" href={`/sneh-milan/${e.slug}`} data={e} />
      ))}
    </div>
  );
}

async function ProfileCommentsLoader({
  profileId,
  currentUserId,
  ownerName,
}: {
  profileId: string;
  currentUserId: string | null;
  ownerName: string;
}) {
  const authClient = await createClient();
  const publicClient = createPublicClient();

  const { data: commentRows } = await authClient
    .from('comments')
    .select('id, body_md, author_id, created_at')
    .eq('commentable_type', 'profile')
    .eq('commentable_id', profileId)
    .eq('moderation_state', 'visible')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(50);

  const commentAuthorIds = [...new Set((commentRows ?? []).map((r) => r.author_id as string))];
  const commentAuthorsRes = commentAuthorIds.length
    ? await publicClient
        .from('profiles')
        .select('id, username, display_name')
        .in('id', commentAuthorIds)
    : { data: [] as { id: string; username: string; display_name: string | null }[] };

  const authorNameMap = new Map(
    (commentAuthorsRes.data ?? []).map((a) => [
      a.id as string,
      (a.display_name as string | null) ?? (a.username as string),
    ]),
  );
  const profileComments = (commentRows ?? []).map((r) => ({
    id: r.id as string,
    body: r.body_md as string,
    authorId: r.author_id as string,
    authorName: authorNameMap.get(r.author_id as string) ?? 'Member',
    createdAtIso: r.created_at as string,
    dateLabel: new Date(r.created_at as string).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
  }));

  return (
    <ProfileComments
      profileId={profileId}
      currentUserId={currentUserId}
      comments={profileComments}
      ownerName={ownerName}
    />
  );
}

// ---------------------------------------------------------------------------
// generateMetadata
// ---------------------------------------------------------------------------

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>;
}): Promise<Metadata> {
  const { locale, username } = await params;
  const t = await getTranslations({ locale, namespace: 'profile' });
  const publicClient = createPublicClient();
  const { data: profile } = await publicClient
    .from('profiles')
    .select('display_name, avatar_url, is_public')
    .eq('username', username)
    .single();

  if (!profile) return { title: t('notFound') };

  const name = (profile.display_name as string | null) ?? username;

  if ((profile.is_public as boolean | null) === false) {
    return { title: t('meta.title', { name }), robots: { index: false } };
  }

  const canonical = `/${locale}/u/${username}`;
  const ogImage = `/api/og/profile/${username}?name=${encodeURIComponent(name)}&locale=${locale}`;
  return {
    title: t('meta.title', { name }),
    description: t('meta.description', { name }),
    alternates: {
      canonical,
      languages: { 'en-IN': `/en/u/${username}` },
    },
    openGraph: {
      title: t('meta.title', { name }),
      description: t('meta.description', { name }),
      url: `${BASE_URL}${canonical}`,
      type: 'website',
      locale,
      images: [{ url: ogImage, width: 1200, height: 630, alt: name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('meta.title', { name }),
      description: t('meta.description', { name }),
      images: [ogImage],
    },
  };
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default async function ProfileViewPage({
  params,
  searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<PageSearchParams>;
}) {
  const [{ locale, username }, sp] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const shortLocale = locale.split('-')[0] ?? 'en';

  const publicClient = createPublicClient();
  const authClientPromise = createClient();

  // Batch 1: profile + all translation namespaces in parallel.
  const [profileRes, t, tPlaces, tInvite] = await Promise.all([
    publicClient
      .from('profiles')
      .select(
        'id, username, display_name, avatar_url, personas, default_persona, primary_locality_id, is_public, created_at',
      )
      .eq('username', username)
      .single(),
    getTranslations({ locale, namespace: 'profile' }),
    getTranslations({ locale, namespace: 'profilePlaces' }),
    getTranslations({ locale, namespace: 'inviteWidget' }),
  ]);

  if (!profileRes.data) notFound();
  const profile = profileRes.data;

  const authClient = await authClientPromise;

  // Batch 2: common data for all tiers + auth, all in parallel.
  const [
    localityRes,
    personaDefsRaw,
    authUserRes,
    i18nRes,
    problemsCountRes,
    circlesCountRes,
    milansCountRes,
    storiesCountRes,
  ] = await Promise.all([
    profile.primary_locality_id
      ? publicClient
          .from('localities')
          .select('name')
          .eq('id', profile.primary_locality_id as string)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    getCachedPersonaDefinitions('individual'),
    authClient.auth.getUser(),
    publicClient
      .from('profiles_i18n')
      .select('bio, tagline')
      .eq('profile_id', profile.id as string)
      .eq('locale', shortLocale)
      .maybeSingle(),
    publicClient
      .from('content')
      .select('id', { count: 'exact', head: true })
      .eq('type', 'problem')
      .eq('author_id', profile.id as string)
      .eq('visibility', 'public')
      .eq('moderation_state', 'visible')
      .is('deleted_at', null),
    publicClient
      .from('action_circle_members')
      .select('circle_id', { count: 'exact', head: true })
      .eq('profile_id', profile.id as string),
    publicClient
      .from('events')
      .select('id', { count: 'exact', head: true })
      .eq('host_id', profile.id as string)
      .eq('visibility', 'public'),
    publicClient
      .from('content')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', profile.id as string)
      .eq('type', 'story')
      .eq('visibility', 'public')
      .eq('moderation_state', 'visible')
      .is('deleted_at', null),
  ]);

  const user = authUserRes.data.user;
  const realIsOwner = user?.id === (profile.id as string);
  // "View as: You | Visitor" (owner only — the query param is inert for
  // anyone else). Flipping `isOwner` here is deliberate: every owner-only
  // branch below (data source, editor UI, CTAs) already keys off this one
  // flag, so previewing re-runs the exact visitor code path server-side
  // instead of hiding owner UI with CSS.
  const viewingAsVisitor = realIsOwner && sp.view === 'visitor';
  const isOwner = realIsOwner && !viewingAsVisitor;
  const isAnon = !user;

  const displayName = (profile.display_name as string | null) ?? username;
  const tagline = (i18nRes.data?.tagline as string | null) ?? null;
  const bio = (i18nRes.data?.bio as string | null) ?? null;
  const avatarUrl = (profile.avatar_url as string | null) ?? null;
  const primaryLocalityName = (localityRes.data?.name as string | null) ?? null;

  const profilePersonas = (profile.personas as string[] | null) ?? [];
  const defaultPersona = (profile.default_persona as string | null) ?? 'sevapremi';
  const personaDefMap = new Map<string, { label: string; helpSlug: string | null }>(
    personaDefsRaw.map((d) => [d.slug, { label: d.label, helpSlug: d.help_slug }]),
  );
  const defaultPersonaLabel = personaDefMap.get(defaultPersona)?.label ?? defaultPersona;
  const otherPersonas = profilePersonas
    .filter((p) => p !== defaultPersona)
    .slice(0, 2)
    .map((slug) => ({ slug, label: personaDefMap.get(slug)?.label ?? slug }));

  const joinedDate = new Date(profile.created_at as string).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const problemsCount = problemsCountRes.count ?? 0;
  const circlesCount = circlesCountRes.count ?? 0;
  const milansCount = milansCountRes.count ?? 0;
  const storiesCount = storiesCountRes.count ?? 0;
  const hasContributions = problemsCount + circlesCount + milansCount + storiesCount > 0;

  // Tier 2 check — owner OR editorial may edit. Skipped entirely while
  // previewing as visitor: a real visitor's editorial status is irrelevant
  // to what the *profile owner* is checking, and running it here would leak
  // the owner's own editorial rights into their visitor preview.
  let isEditor = isOwner;
  if (!isOwner && user && !viewingAsVisitor) {
    const { data: isEditorial } = await authClient.rpc('is_editorial');
    isEditor = isEditorial === true;
  }

  // Person JSON-LD is teaser-only — safe for all tiers.
  const personJsonLd = buildPersonJsonLd({
    username,
    name: displayName,
    tagline,
    imageUrl: avatarUrl,
    locale,
  });

  // -------------------------------------------------------------------------
  // Shared header elements used by both anon and authed renders.
  // -------------------------------------------------------------------------

  const initials = nameInitials(displayName);
  const signInReturnTo = encodeURIComponent(`/${locale}/u/${username}`);

  // Identity header — breadcrumb, avatar, name, chips, meta, action row.
  function IdentityHeader({ actionRow }: { actionRow: React.ReactNode }) {
    return (
      <>
        {/* Breadcrumb */}
        <Link
          href="/members"
          className="text-brand-700 mb-6 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {t('backToMembers')}
        </Link>

        <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            {/* Avatar 64px */}
            <span
              className={cn(
                'bg-surface-sunken text-ink-muted relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full text-base font-semibold',
              )}
              aria-hidden="true"
            >
              {avatarUrl ? (
                <Image src={avatarUrl} alt="" fill className="object-cover" sizes="64px" priority />
              ) : (
                initials
              )}
            </span>

            <div className="min-w-0">
              {/* Name H1 — Fraunces title per §3.1 */}
              <h1 className="font-display text-ink text-2xl font-bold tracking-tight sm:text-3xl">
                {displayName}
              </h1>

              {/* Chip row: default persona (indigo trust) + ≤ 2 other personas */}
              {(defaultPersona || otherPersonas.length > 0) && (
                <ul className="mt-2 flex flex-wrap items-center gap-1.5" aria-label="Roles">
                  {defaultPersona && (
                    <li>
                      <Chip tone="cta">
                        <HelpAnchor slug={`persona-${defaultPersona}`}>
                          {defaultPersonaLabel}
                        </HelpAnchor>
                      </Chip>
                    </li>
                  )}
                  {otherPersonas.map((p) => (
                    <li key={p.slug}>
                      <Chip tone="label">
                        <HelpAnchor slug={`persona-${p.slug}`}>{p.label}</HelpAnchor>
                      </Chip>
                    </li>
                  ))}
                </ul>
              )}

              {/* Meta line: locality + joined date */}
              <p className="text-ink-muted mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                {primaryLocalityName && (
                  <span className="flex items-center gap-1">
                    <MapPin size={13} aria-hidden="true" />
                    {primaryLocalityName}
                  </span>
                )}
                <span>Joined {joinedDate}</span>
              </p>

              {/* Tagline */}
              {tagline && <p className="text-ink-muted mt-2 max-w-prose text-sm">{tagline}</p>}
            </div>
          </div>

          {/* Action row — hidden on mobile (mirrored in StickyActionBar) */}
          {actionRow && <div className="hidden shrink-0 flex-wrap gap-2 sm:flex">{actionRow}</div>}
        </header>
      </>
    );
  }

  // Contribution strip (above the wall for anon — trust facts are the public face).
  function ContributionStrip() {
    if (!hasContributions) return null;
    return (
      <div
        className="border-border mt-6 flex flex-wrap gap-x-8 gap-y-2 border-y py-4"
        aria-label="Contribution summary"
      >
        {problemsCount > 0 && (
          <div>
            <span className="text-ink text-base font-semibold">
              {problemsCount.toLocaleString('en-IN')}
            </span>
            <span className="text-ink-muted ml-1 text-sm">
              problem{problemsCount !== 1 ? 's' : ''}
            </span>
          </div>
        )}
        {circlesCount > 0 && (
          <div>
            <span className="text-ink text-base font-semibold">
              {circlesCount.toLocaleString('en-IN')}
            </span>
            <span className="text-ink-muted ml-1 text-sm">
              circle{circlesCount !== 1 ? 's' : ''}
            </span>
          </div>
        )}
        {milansCount > 0 && (
          <div>
            <span className="text-ink text-base font-semibold">
              {milansCount.toLocaleString('en-IN')}
            </span>
            <span className="text-ink-muted ml-1 text-sm">milan{milansCount !== 1 ? 's' : ''}</span>
          </div>
        )}
        {storiesCount > 0 && (
          <div>
            <span className="text-ink text-base font-semibold">
              {storiesCount.toLocaleString('en-IN')}
            </span>
            <span className="text-ink-muted ml-1 text-sm">
              {storiesCount !== 1 ? 'stories' : 'story'}
            </span>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // PRIVATE profile: only owner + editorial see the body.
  // -------------------------------------------------------------------------
  const isPrivate = (profile.is_public as boolean | null) === false;
  if (isPrivate && !isOwner && !isEditor) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Link
          href="/members"
          className="text-brand-700 mb-6 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {t('backToMembers')}
        </Link>

        {/* This is the true visitor output for a private profile — but the
            owner previewing it must still be able to switch back, since the
            normal ViewAsToggle render (below the private-wall early return)
            is never reached from here. */}
        {realIsOwner && viewingAsVisitor && (
          <div className="mb-6">
            <Suspense fallback={null}>
              <ViewAsToggle active="visitor" />
            </Suspense>
          </div>
        )}

        <div className="bg-surface-raised mx-auto mt-8 max-w-md rounded-2xl px-6 py-8 text-center shadow-sm ring-1 ring-black/5">
          <span
            className="bg-surface-sunken mx-auto grid h-12 w-12 place-items-center rounded-full"
            aria-hidden="true"
          >
            <Lock size={20} className="text-ink-muted" />
          </span>
          <h2 className="text-ink mt-4 text-lg font-semibold">This profile is private</h2>
          <p className="text-ink-muted mt-2 text-sm">
            {displayName} has chosen to keep their profile private.
          </p>
          <div className="mt-6">
            <Link
              href="/members"
              className={buttonVariants({ variant: 'outline', tone: 'primary', size: 'md' })}
            >
              {t('backToMembers')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // TIER 0 — anonymous: identity header + contribution strip + sign-in wall.
  // -------------------------------------------------------------------------
  if (isAnon) {
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdScript(personJsonLd) }}
        />
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <IdentityHeader
            actionRow={
              <Link
                href={`/login?next=${signInReturnTo}` as never}
                className={buttonVariants({ variant: 'solid', tone: 'primary', size: 'md' })}
              >
                Follow
              </Link>
            }
          />

          <ContributionStrip />

          {/* Sign-in wall */}
          <section aria-labelledby="signin-wall-heading" className="mt-8">
            <div className="bg-surface-raised mx-auto max-w-md rounded-2xl px-6 py-8 text-center shadow-sm ring-1 ring-black/5">
              <span
                className="bg-surface-sunken mx-auto grid h-12 w-12 place-items-center rounded-full"
                aria-hidden="true"
              >
                <Lock size={20} className="text-ink-muted" />
              </span>
              <h2 id="signin-wall-heading" className="text-ink mt-4 text-lg font-semibold">
                {t('wall.heading', { name: displayName })}
              </h2>
              <p className="text-ink-muted mt-2 text-sm">{t('wall.body')}</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Link
                  href={`/login?next=${signInReturnTo}` as never}
                  className={buttonVariants({ variant: 'solid', tone: 'primary', size: 'md' })}
                >
                  {t('wall.signIn')}
                </Link>
                <Link
                  href="/join"
                  className={buttonVariants({ variant: 'link', tone: 'primary', size: 'md' })}
                >
                  {t('wall.register')}
                </Link>
              </div>
            </div>
          </section>
        </div>

        {/* Mobile sticky bar — one page-owned bar (§6.5) */}
        <StickyActionBar
          variant="anon"
          signInLabel="Sign in to follow"
          signInHref={`/login?next=${signInReturnTo}`}
        />
      </>
    );
  }

  // -------------------------------------------------------------------------
  // TIER 1+ — signed in. Batch all above-fold queries in parallel.
  // -------------------------------------------------------------------------

  const [
    saveFollowPair,
    publicPlacesRes,
    interestRowsRes,
    viewerProfileRes,
    purposeRes,
    opportunitiesRes,
    portfolioRes,
  ] = await Promise.all([
    // Save + follow state (non-owner only)
    user && !isOwner
      ? Promise.all([
          authClient
            .from('reactions')
            .select('kind')
            .eq('entity_type', 'profile')
            .eq('entity_id', profile.id as string)
            .eq('user_id', user.id)
            .eq('kind', 'save')
            .maybeSingle(),
          authClient
            .from('user_follows')
            .select('entity_id')
            .eq('follower_id', user.id)
            .eq('entity_type', 'profile')
            .eq('entity_id', profile.id as string)
            .maybeSingle(),
        ])
      : Promise.resolve([null, null] as const),
    // Public places (visible to all signed-in viewers)
    publicClient
      .from('profile_places_safe')
      .select('id, kind, title, is_primary, sort_order')
      .eq('profile_id', profile.id as string)
      .order('sort_order'),
    // Member interests — profile_interests_named view resolves labels in one query.
    authClient
      .from('profile_interests_named')
      .select('entity_type, entity_id, label, slug')
      .eq('follower_id', profile.id as string),
    // Viewer's own personas for CTA registry (non-owner only)
    user && !isOwner
      ? authClient.from('profiles').select('personas').eq('id', user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    // Purpose facet (ADR 018). Owner reads their own row (drafts included);
    // everyone else goes through the anon client so RLS only returns a
    // 'listed' row — editorial viewers see exactly what visitors see.
    (isOwner ? authClient : publicClient)
      .from('profile_facets')
      .select('status, data')
      .eq('profile_id', profile.id as string)
      .eq('facet_kind', 'purpose')
      .maybeSingle(),
    // Opportunities (Slice G, ADR 019). Owner reads all their rows; everyone
    // else (editorial included) goes through the anon client so RLS returns
    // only public+active asks — moderators see exactly what visitors see.
    (isOwner ? authClient : publicClient)
      .from('member_opportunities')
      .select('seeking_kind, description, status, visibility')
      .eq('profile_id', profile.id as string),
    // Portfolio (Slice H, ADR 020). Same client split: owner reads all their
    // rows; everyone else goes through the anon client so RLS returns only
    // public items. DB-ordered: dated items newest first, undated after.
    (isOwner ? authClient : publicClient)
      .from('portfolio_items')
      .select('id, kind, title, description, url, happened_on, visibility')
      .eq('profile_id', profile.id as string)
      .order('happened_on', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false }),
  ]);

  const savedByViewer = Boolean(saveFollowPair[0]?.data);
  const followedByViewer = Boolean(saveFollowPair[1]?.data);
  const publicPlaces = publicPlacesRes.data;

  // Purpose sections (Slice D — Part 1). Visitors get a section only when the
  // row is listed AND the section is toggled public AND non-empty; the owner
  // always gets the editor card (coach card when empty). Private data for a
  // non-listed row never reaches a visitor render: RLS already withheld it.
  const purposeData = parsePurposeData(purposeRes.data?.data);
  const purposeListed = (purposeRes.data?.status as string | undefined) === 'listed';

  // Opportunities (Slice G, ADR 019) in canonical kind order. RLS already
  // scopes what each viewer may read; the visitor render additionally filters
  // to public+active as defence in depth.
  const opportunityItems = (((opportunitiesRes.data ?? []) as OpportunityItem[]) || [])
    .slice()
    .sort((a, b) => SEEKING_KINDS.indexOf(a.seeking_kind) - SEEKING_KINDS.indexOf(b.seeking_kind));
  const visibleOpportunities = opportunityItems.filter(
    (item) => item.status === 'active' && item.visibility === 'public',
  );

  // Portfolio (Slice H, ADR 020). RLS already scopes what each viewer may
  // read; the visitor render additionally filters to public as defence in
  // depth.
  const portfolioItems = (portfolioRes.data ?? []) as PortfolioItem[];
  const visiblePortfolioItems = portfolioItems.filter((item) => item.visibility === 'public');

  // `gated` (P4 Slice E/F): the five sections that only have this session's
  // PurposeSectionGate cover them behind the "Add more sections" sheet when
  // empty. Slice D's three sections (identity, learning, values) stay
  // ungated — they're the seeded coaching cards every owner always sees.
  function renderPurposeSection(config: PurposeSectionConfig, gated = false) {
    const hasContent = purposeSectionHasContent(purposeData, config.key);
    if (isOwner) {
      const card = (
        <section aria-labelledby={config.headingId} className="scroll-mt-28">
          <PurposeSectionCard
            locale={shortLocale}
            config={config}
            initialData={(purposeData[config.key] ?? {}) as Record<string, unknown>}
            initialShow={purposeData.visibility[config.key] === 'public'}
            hasContent={hasContent}
          />
        </section>
      );
      if (!gated) return card;
      return (
        <PurposeSectionGate sectionKey={config.key} hasContent={hasContent}>
          {card}
        </PurposeSectionGate>
      );
    }
    if (!purposeListed || !purposeSectionVisibleToVisitors(purposeData, config.key)) return null;
    return (
      <section aria-labelledby={config.headingId} className="scroll-mt-28">
        <SectionHeader title={config.title} headingId={config.headingId} />
        <PurposeSectionBody
          fields={config.fields}
          data={(purposeData[config.key] ?? {}) as Record<string, unknown>}
        />
      </section>
    );
  }

  // "People who inspire me" (Slice E) uses a bespoke card/body pair — its
  // data is a repeatable {name, category, note} list, not flat fields — so it
  // gets its own render function alongside renderPurposeSection.
  function renderInspirationsSection() {
    const hasContent = purposeSectionHasContent(purposeData, PURPOSE_SECTION_INSPIRATIONS.key);
    if (isOwner) {
      return (
        <PurposeSectionGate sectionKey={PURPOSE_SECTION_INSPIRATIONS.key} hasContent={hasContent}>
          <section
            aria-labelledby={PURPOSE_SECTION_INSPIRATIONS.headingId}
            className="scroll-mt-28"
          >
            <PurposeInspirationsCard
              locale={shortLocale}
              config={PURPOSE_SECTION_INSPIRATIONS}
              initialData={
                (purposeData[PURPOSE_SECTION_INSPIRATIONS.key] ?? {}) as Record<string, unknown>
              }
              initialShow={purposeData.visibility[PURPOSE_SECTION_INSPIRATIONS.key] === 'public'}
              hasContent={hasContent}
            />
          </section>
        </PurposeSectionGate>
      );
    }
    if (
      !purposeListed ||
      !purposeSectionVisibleToVisitors(purposeData, PURPOSE_SECTION_INSPIRATIONS.key)
    ) {
      return null;
    }
    const people = (purposeData.inspirations?.people ?? []) as InspirationPerson[];
    return (
      <section aria-labelledby={PURPOSE_SECTION_INSPIRATIONS.headingId} className="scroll-mt-28">
        <SectionHeader
          title={PURPOSE_SECTION_INSPIRATIONS.title}
          headingId={PURPOSE_SECTION_INSPIRATIONS.headingId}
        />
        <PurposeInspirationsBody people={people} />
      </section>
    );
  }

  // Options for the owner-only "Add more sections" sheet — the five gated
  // sections, each with a one-line description. Sections that already have
  // content are excluded automatically by AddMoreSectionsSheet itself.
  const addMoreSectionOptions: AddMoreSectionOption[] = [
    {
      key: PURPOSE_SECTION_INSPIRATIONS.key,
      title: PURPOSE_SECTION_INSPIRATIONS.title,
      description: 'Name the people whose example moves you.',
      hasContent: purposeSectionHasContent(purposeData, PURPOSE_SECTION_INSPIRATIONS.key),
    },
    {
      key: PURPOSE_SECTION_NATURE.key,
      title: PURPOSE_SECTION_NATURE.title,
      description: 'Causes you care about and practices you keep for the planet.',
      hasContent: purposeSectionHasContent(purposeData, PURPOSE_SECTION_NATURE.key),
    },
    {
      key: PURPOSE_SECTION_LIFESTYLE.key,
      title: PURPOSE_SECTION_LIFESTYLE.title,
      description: 'Hobbies, sport, music, food, and travel.',
      hasContent: purposeSectionHasContent(purposeData, PURPOSE_SECTION_LIFESTYLE.key),
    },
    {
      key: PURPOSE_SECTION_WISHLIST.key,
      title: PURPOSE_SECTION_WISHLIST.title,
      description: 'Your dreams, bucket list, and the legacy you want to leave.',
      hasContent: purposeSectionHasContent(purposeData, PURPOSE_SECTION_WISHLIST.key),
    },
    {
      key: PURPOSE_SECTION_COMMUNITIES_EXTRAS.key,
      title: PURPOSE_SECTION_COMMUNITIES_EXTRAS.title,
      description: 'Places you loved living in, aspire to live in, and communities online.',
      hasContent: purposeSectionHasContent(purposeData, PURPOSE_SECTION_COMMUNITIES_EXTRAS.key),
    },
  ];

  // Profile strength (UX spec): a quiet, informational count across every
  // trackable section — the 3 seeded purpose sections, the 5 gated ones, the
  // reuse-only sections that already render elsewhere on this page,
  // Opportunities (Slice G) and Portfolio (Slice H) — all 14 now ship.
  const hasProblemsFollowed = (interestRowsRes.data ?? []).some(
    (r) => r.entity_type === 'locality' || r.entity_type === 'category',
  );
  const profileStrengthFilled = [
    purposeSectionHasContent(purposeData, 'identity_extras'),
    purposeSectionHasContent(purposeData, 'learning'),
    hasProblemsFollowed,
    hasContributions,
    circlesCount > 0 || milansCount > 0,
    publicPlaces !== null && publicPlaces !== undefined && publicPlaces.length > 0,
    purposeSectionHasContent(purposeData, 'inspirations'),
    purposeSectionHasContent(purposeData, 'nature'),
    purposeSectionHasContent(purposeData, 'values'),
    purposeSectionHasContent(purposeData, 'lifestyle'),
    purposeSectionHasContent(purposeData, 'wishlist'),
    purposeSectionHasContent(purposeData, 'communities_extras'),
    opportunityItems.length > 0,
    portfolioItems.length > 0,
  ].filter(Boolean).length;
  const profileStrengthTotal = 14;

  type NamedInterest = {
    entity_type: string;
    entity_id: string;
    label: string | null;
    slug: string | null;
  };
  const namedInterests = (interestRowsRes.data ?? []) as NamedInterest[];

  const toItems = (type: string) =>
    namedInterests
      .filter((r) => r.entity_type === type && r.label)
      .map((r) => ({ id: r.entity_id, label: r.label! }));

  const localityItems = toItems('locality');
  const categoryItems = toItems('category');
  const swavikasItems = toItems('swavikas_track');
  const tagItems = toItems('tag');

  // Owner-only options + data.
  const inviteStats = { clicked: 0, joined: 0, totalPoints: 0 };
  let pointsBalance = 0;
  let activeRoles: string[] = [];
  let localityOptions: { id: string; label: string }[] = [];
  let categoryOptions: { id: string; label: string }[] = [];
  let swavikasOptions: { id: string; label: string }[] = [];

  if (isOwner && user) {
    const [localityOpts, categoryOpts, tracksRes, referralsRes, ledgerRes, rolesRes] =
      await Promise.all([
        getCachedLocalityOptions(),
        getCachedCategoryOptions(),
        publicClient
          .from('content')
          .select('id')
          .eq('type', 'swavikas_track')
          .eq('visibility', 'public')
          .eq('moderation_state', 'visible')
          .is('deleted_at', null)
          .limit(200),
        authClient
          .from('affiliate_referrals')
          .select('status, points_awarded')
          .eq('referrer_id', user.id),
        authClient
          .from('points_ledger')
          .select('balance_after')
          .eq('profile_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        authClient
          .from('platform_roles')
          .select('role')
          .eq('user_id', user.id)
          .is('revoked_at', null),
      ]);

    localityOptions = localityOpts;
    categoryOptions = categoryOpts;
    const swavikasTrackIds = (tracksRes.data ?? []).map((tr) => tr.id as string);
    swavikasOptions =
      swavikasTrackIds.length > 0
        ? (
            (
              await publicClient
                .from('content_i18n')
                .select('content_id, title')
                .in('content_id', swavikasTrackIds)
                .eq('locale', shortLocale)
            ).data ?? []
          ).map((r) => ({ id: r.content_id as string, label: r.title as string }))
        : [];

    for (const row of referralsRes.data ?? []) {
      if (row.status === 'clicked') inviteStats.clicked++;
      if (row.status === 'signed_up' || row.status === 'rewarded') inviteStats.joined++;
      if (row.status === 'rewarded')
        inviteStats.totalPoints += (row.points_awarded as number | null) ?? 0;
    }
    pointsBalance = (ledgerRes.data?.balance_after as number | null) ?? 0;
    activeRoles = (rolesRes.data ?? []).map((r) => r.role as string);
  }

  const placeKindLabels: Record<string, string> = {
    home: tPlaces('kinds.home'),
    work: tPlaces('kinds.work'),
    native: tPlaces('kinds.native'),
    vacation: tPlaces('kinds.vacation'),
    other: tPlaces('kinds.other'),
    want_to_transform: tPlaces('kinds.want_to_transform'),
    aspire_to_visit: tPlaces('kinds.aspire_to_visit'),
    volunteer_target: tPlaces('kinds.volunteer_target'),
  };

  const inviteLink = isOwner ? `${BASE_URL}/join?ref=${encodeURIComponent(username)}` : null;
  const waLink = inviteLink
    ? `https://wa.me/?text=${encodeURIComponent(tInvite('whatsappText', { link: inviteLink }))}`
    : null;

  // Viewer personas for CTA registry (rule 11).
  let viewerPersonas: string[] = profilePersonas;
  if (user && !isOwner && viewerProfileRes.data) {
    viewerPersonas = (viewerProfileRes.data?.personas as string[] | null) ?? [];
  }
  const ctaList = getCtas('person', viewerPersonas as never);
  // Follow/Save are real, mutating actions — during "view as visitor" the
  // acting user is still the real owner, so these must stay off even though
  // read-only content (`isOwner`, flipped) renders the visitor's view. A real
  // visitor is never the owner, so `!realIsOwner` (not the flipped `isOwner`)
  // is the correct guard here.
  const viewerIsSomeoneElse = !realIsOwner && Boolean(user);
  const showFollowCta = viewerIsSomeoneElse && ctaList.some((c) => c.action === 'follow');

  // Action elements.
  const editEl = isEditor ? (
    <Link
      href={`/u/${username}/edit` as never}
      className={buttonVariants({ variant: 'solid', tone: 'primary', size: 'md' })}
    >
      {t('editProfile')}
    </Link>
  ) : null;

  const followEl = showFollowCta ? (
    <FollowButton profileId={profile.id as string} initialFollowing={followedByViewer} />
  ) : null;

  const saveShareEl = viewerIsSomeoneElse ? (
    <SaveShareButtons
      profileId={profile.id as string}
      initialSaved={savedByViewer}
      shareUrl={`${BASE_URL}/${locale}/u/${username}`}
      shareTitle={displayName}
    />
  ) : null;

  const hasDesktopActions = Boolean(editEl || followEl || saveShareEl);
  const hasMobileActions = Boolean(followEl || saveShareEl || editEl);

  const showActiveIn = isOwner || circlesCount > 0 || milansCount > 0;

  // Section rail (UX spec "Section rail"). Built from the exact same
  // booleans that gate the JSX below, not a parallel copy of the rules —
  // when a visitor wouldn't see a section, it isn't in their rail either.
  type RailState = 'visible' | 'hidden' | 'empty';
  function purposeRailState(key: PurposeSectionKey): RailState {
    if (!purposeSectionHasContent(purposeData, key)) return 'empty';
    return purposeData.visibility[key] === 'public' ? 'visible' : 'hidden';
  }
  // `hasContributions` (problems/circles/milans/stories only) is a narrower
  // signal than ProfileContributionSection's `hasAnyPublicContribution`
  // (which also counts seva hours/points) — reusing it here avoids adding a
  // second blocking Batch-2 fetch just to compute one rail boolean (Rule 5,
  // India-4G LCP budget). The gap: a member with *only* seva-hours/points and
  // no authored content would miss the Contribution chip even though the
  // (Suspense-streamed) section itself would still render for them.
  const contributionVisibleToVisitor = hasContributions;

  const railSectionDefs: Array<{
    id: string;
    label: string;
    ownerState: RailState;
    visibleToVisitor: boolean;
    gatedKey?: PurposeSectionKey;
  }> = [
    ...(bio
      ? [
          {
            id: 'about-heading',
            label: 'About',
            ownerState: 'visible' as const,
            visibleToVisitor: true,
          },
        ]
      : []),
    {
      id: PURPOSE_SECTION_IDENTITY.headingId,
      label: PURPOSE_SECTION_IDENTITY.title,
      ownerState: purposeRailState(PURPOSE_SECTION_IDENTITY.key),
      visibleToVisitor:
        purposeListed && purposeSectionVisibleToVisitors(purposeData, PURPOSE_SECTION_IDENTITY.key),
    },
    {
      id: PURPOSE_SECTION_LEARNING.headingId,
      label: PURPOSE_SECTION_LEARNING.title,
      ownerState: purposeRailState(PURPOSE_SECTION_LEARNING.key),
      visibleToVisitor:
        purposeListed && purposeSectionVisibleToVisitors(purposeData, PURPOSE_SECTION_LEARNING.key),
    },
    ...(publicPlaces && publicPlaces.length > 0
      ? [
          {
            id: 'places-heading',
            label: t('places'),
            ownerState: 'visible' as const,
            visibleToVisitor: true,
          },
        ]
      : []),
    {
      id: PURPOSE_SECTION_INSPIRATIONS.headingId,
      label: PURPOSE_SECTION_INSPIRATIONS.title,
      ownerState: purposeRailState(PURPOSE_SECTION_INSPIRATIONS.key),
      visibleToVisitor:
        purposeListed &&
        purposeSectionVisibleToVisitors(purposeData, PURPOSE_SECTION_INSPIRATIONS.key),
      gatedKey: PURPOSE_SECTION_INSPIRATIONS.key,
    },
    {
      id: PURPOSE_SECTION_NATURE.headingId,
      label: PURPOSE_SECTION_NATURE.title,
      ownerState: purposeRailState(PURPOSE_SECTION_NATURE.key),
      visibleToVisitor:
        purposeListed && purposeSectionVisibleToVisitors(purposeData, PURPOSE_SECTION_NATURE.key),
      gatedKey: PURPOSE_SECTION_NATURE.key,
    },
    {
      id: 'contribution-heading',
      label: 'Contribution',
      ownerState: 'visible',
      visibleToVisitor: contributionVisibleToVisitor,
    },
    ...(showActiveIn
      ? [
          {
            id: 'active-in-heading',
            label: 'Active in',
            ownerState: 'visible' as const,
            visibleToVisitor: true,
          },
        ]
      : []),
    {
      id: PURPOSE_SECTION_COMMUNITIES_EXTRAS.headingId,
      label: PURPOSE_SECTION_COMMUNITIES_EXTRAS.title,
      ownerState: purposeRailState(PURPOSE_SECTION_COMMUNITIES_EXTRAS.key),
      visibleToVisitor:
        purposeListed &&
        purposeSectionVisibleToVisitors(purposeData, PURPOSE_SECTION_COMMUNITIES_EXTRAS.key),
      gatedKey: PURPOSE_SECTION_COMMUNITIES_EXTRAS.key,
    },
    { id: 'interests-heading', label: 'Interests', ownerState: 'visible', visibleToVisitor: true },
    {
      // Opportunities (Slice G, ADR 019) — same booleans as the JSX below:
      // dimmed 'empty' chip → coach card; 'hidden' when items exist but none
      // is public+active (all private or fulfilled).
      id: 'opportunities-heading',
      label: "Opportunities I'm seeking",
      ownerState:
        opportunityItems.length === 0
          ? 'empty'
          : visibleOpportunities.length > 0
            ? 'visible'
            : 'hidden',
      visibleToVisitor: visibleOpportunities.length > 0,
    },
    {
      // Portfolio (Slice H, ADR 020) — same tri-state as Opportunities:
      // dimmed 'empty' chip → coach card; 'hidden' when items exist but none
      // is public.
      id: 'portfolio-heading',
      label: 'Portfolio',
      ownerState:
        portfolioItems.length === 0
          ? 'empty'
          : visiblePortfolioItems.length > 0
            ? 'visible'
            : 'hidden',
      visibleToVisitor: visiblePortfolioItems.length > 0,
    },
    {
      id: PURPOSE_SECTION_VALUES.headingId,
      label: PURPOSE_SECTION_VALUES.title,
      ownerState: purposeRailState(PURPOSE_SECTION_VALUES.key),
      visibleToVisitor:
        purposeListed && purposeSectionVisibleToVisitors(purposeData, PURPOSE_SECTION_VALUES.key),
    },
    {
      id: PURPOSE_SECTION_LIFESTYLE.headingId,
      label: PURPOSE_SECTION_LIFESTYLE.title,
      ownerState: purposeRailState(PURPOSE_SECTION_LIFESTYLE.key),
      visibleToVisitor:
        purposeListed &&
        purposeSectionVisibleToVisitors(purposeData, PURPOSE_SECTION_LIFESTYLE.key),
      gatedKey: PURPOSE_SECTION_LIFESTYLE.key,
    },
    {
      id: PURPOSE_SECTION_WISHLIST.headingId,
      label: PURPOSE_SECTION_WISHLIST.title,
      ownerState: purposeRailState(PURPOSE_SECTION_WISHLIST.key),
      visibleToVisitor:
        purposeListed && purposeSectionVisibleToVisitors(purposeData, PURPOSE_SECTION_WISHLIST.key),
      gatedKey: PURPOSE_SECTION_WISHLIST.key,
    },
    { id: 'wall-heading', label: 'Wall', ownerState: 'visible', visibleToVisitor: true },
  ];

  const railSections: ProfileRailSection[] = isOwner
    ? railSectionDefs.map(({ id, label, ownerState, gatedKey }) => ({
        id,
        label,
        state: ownerState,
        gatedKey,
      }))
    : railSectionDefs
        .filter((d) => d.visibleToVisitor)
        .map(({ id, label }) => ({ id, label, state: 'visible' as const }));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(personJsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <IdentityHeader
          actionRow={
            hasDesktopActions ? (
              <>
                {editEl}
                {followEl}
                {saveShareEl}
              </>
            ) : null
          }
        />

        <ContributionStrip />

        {/* View as: You | Visitor — real-owner-gated, independent of the
            `isOwner` flip above so the control stays visible while previewing.
            Suspense is required here: ViewAsToggle reads useSearchParams(),
            which Next.js otherwise de-opts the whole route to client-side
            rendering to support. */}
        {realIsOwner && (
          <div className="mt-6">
            <Suspense fallback={null}>
              <ViewAsToggle active={viewingAsVisitor ? 'visitor' : 'owner'} />
            </Suspense>
          </div>
        )}

        {/* Main content */}
        <PurposeRevealProvider>
          <div className="mt-8 lg:grid lg:grid-cols-[220px_1fr] lg:items-start lg:gap-10">
            <ProfileSectionRail sections={railSections} />
            <div className="min-w-0 space-y-10">
              {/* Profile strength — quiet, informational, owner only (UX spec) */}
              {isOwner && (
                <ProfileStrengthMeter filled={profileStrengthFilled} total={profileStrengthTotal} />
              )}

              {/* Inline editor — owner/admin only */}
              {isEditor && (
                <InlineProfileEditor
                  locale={shortLocale}
                  initialDisplayName={displayName}
                  initialTagline={tagline ?? ''}
                  initialBio={bio ?? ''}
                  targetProfileId={isOwner ? undefined : (profile.id as string)}
                  isOwner={isOwner}
                />
              )}

              {/* Invite & Earn — owner only */}
              {isOwner && inviteLink && waLink && (
                <section
                  aria-labelledby="invite-heading"
                  className="bg-surface-raised rounded-2xl p-5 ring-1 ring-black/5"
                >
                  <h2 id="invite-heading" className="text-ink text-base font-semibold">
                    {tInvite('heading')}
                  </h2>
                  <p className="text-ink-muted mt-1 text-sm">{tInvite('subheading')}</p>
                  <div className="mt-4">
                    <p className="text-ink-muted mb-1.5 text-xs font-medium">{tInvite('link')}</p>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <p className="border-border bg-surface text-ink min-w-0 flex-1 truncate rounded-lg border px-3 py-2 text-sm">
                        {inviteLink}
                      </p>
                      <CopyButton
                        text={inviteLink}
                        label={tInvite('copyLink')}
                        copiedLabel={tInvite('copied')}
                      />
                    </div>
                  </div>
                  <div className="mt-4">
                    <p className="text-ink-muted mb-2 text-xs font-semibold">
                      {tInvite('stats.heading')}
                    </p>
                    <div className="text-ink flex flex-wrap gap-4 text-sm">
                      <span>{tInvite('stats.clicked', { count: inviteStats.clicked })}</span>
                      <span>{tInvite('stats.joined', { count: inviteStats.joined })}</span>
                      <span>{tInvite('stats.points', { points: inviteStats.totalPoints })}</span>
                    </div>
                  </div>
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="bg-whatsapp hover:bg-whatsapp-hover mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    {tInvite('whatsapp')}
                  </a>
                </section>
              )}

              {/* About */}
              {bio && (
                <section aria-labelledby="about-heading" className="scroll-mt-28">
                  <SectionHeader title="About" headingId="about-heading" />
                  <p className="text-ink leading-relaxed">{bio}</p>
                </section>
              )}

              {/* Purpose sections 1–2 (Slice D): identity long-tail + learning journey */}
              {renderPurposeSection(PURPOSE_SECTION_IDENTITY)}
              {renderPurposeSection(PURPOSE_SECTION_LEARNING)}

              {/* Places */}
              {publicPlaces && publicPlaces.length > 0 && (
                <section aria-labelledby="places-heading" className="scroll-mt-28">
                  <h3 id="places-heading" className="text-ink-muted mb-3 text-sm font-semibold">
                    {t('places')}
                  </h3>
                  <ul className="space-y-2">
                    {publicPlaces.map((place) => (
                      <li
                        key={place.id as string}
                        className="bg-surface-raised flex items-center gap-3 rounded-2xl px-4 py-3 ring-1 ring-black/5"
                      >
                        <MapPin size={15} className="text-ink-muted shrink-0" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="text-ink text-sm font-medium">{place.title as string}</p>
                          <p className="text-ink-muted text-xs">
                            {placeKindLabels[place.kind as string] ?? place.kind}
                            {(place.is_primary as boolean) && ` · ${tPlaces('primary')}`}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Purpose sections 7–8 (Slice E): people who inspire me + nature & environment */}
              {renderInspirationsSection()}
              {renderPurposeSection(PURPOSE_SECTION_NATURE, true)}

              {/* Contribution: public counts only (Slice A — hours/₹ stay on the owner dashboard) */}
              <Suspense fallback={<SectionSkeleton />}>
                <ProfileContributionSection profileId={profile.id as string} isOwner={isOwner} />
              </Suspense>

              {/* Active in: circles + milans as EntityMiniCard grids */}
              {showActiveIn && (
                <section aria-labelledby="active-in-heading" className="scroll-mt-28">
                  <SectionHeader title="Active in" headingId="active-in-heading" />
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-ink-muted mb-3 text-sm font-semibold">Action Circles</h3>
                      <Suspense fallback={<SectionSkeleton />}>
                        <ProfileCirclesSection
                          profileId={profile.id as string}
                          isOwner={isOwner}
                          localityName={primaryLocalityName}
                        />
                      </Suspense>
                    </div>
                    <div>
                      <h3 className="text-ink-muted mb-3 text-sm font-semibold">Local Circles</h3>
                      <Suspense fallback={<SectionSkeleton />}>
                        <ProfileLocalCirclesSection
                          profileId={profile.id as string}
                          isOwner={isOwner}
                        />
                      </Suspense>
                    </div>
                    <div>
                      <h3 className="text-ink-muted mb-3 text-sm font-semibold">Sneh Milan</h3>
                      <Suspense fallback={<SectionSkeleton />}>
                        <ProfileEventsSection profileId={profile.id as string} isOwner={isOwner} />
                      </Suspense>
                    </div>
                  </div>
                </section>
              )}

              {/* Purpose section 5 long-tail (Slice F): more communities */}
              {renderPurposeSection(PURPOSE_SECTION_COMMUNITIES_EXTRAS, true)}

              {/* Interests */}
              <section aria-labelledby="interests-heading" className="scroll-mt-28">
                <SectionHeader title="Interests" headingId="interests-heading" />
                <div className="space-y-6">
                  <InterestSection
                    title="Locations I care for"
                    entityType="locality"
                    items={localityItems}
                    options={localityOptions}
                    isOwner={isOwner}
                    emptyHint={
                      isOwner
                        ? 'Add the places you want to follow and serve.'
                        : 'No locations followed yet.'
                    }
                  />
                  <InterestSection
                    title="Problem categories"
                    entityType="category"
                    items={categoryItems}
                    options={categoryOptions}
                    isOwner={isOwner}
                    emptyHint={
                      isOwner
                        ? 'Pick the kinds of problems you want to help with.'
                        : 'No categories followed yet.'
                    }
                  />
                  <InterestSection
                    title="Samaj Vikas"
                    entityType="swavikas_track"
                    items={swavikasItems}
                    options={swavikasOptions}
                    isOwner={isOwner}
                    emptyHint={
                      isOwner
                        ? 'Follow the Samaj Vikas tracks you want to grow in.'
                        : 'No Samaj Vikas areas followed yet.'
                    }
                  />
                  <InterestSection
                    title="Topics"
                    entityType="tag"
                    items={tagItems}
                    options={[]}
                    isOwner={isOwner}
                    emptyHint={
                      isOwner ? 'Add topics on your edit page.' : 'No topics followed yet.'
                    }
                  />
                </div>
              </section>

              {/* Opportunities (section 10, Slice G, ADR 019): per-item asks.
                  Owner always gets the editor card; visitors — including the
                  owner previewing as visitor, whose fetch already went through
                  the public client via the flipped isOwner — only see a
                  section when at least one public+active ask exists. */}
              {isOwner ? (
                <section aria-labelledby="opportunities-heading" className="scroll-mt-28">
                  <OpportunitiesCard locale={shortLocale} items={opportunityItems} />
                </section>
              ) : (
                visibleOpportunities.length > 0 && (
                  <section aria-labelledby="opportunities-heading" className="scroll-mt-28">
                    <SectionHeader
                      title="Opportunities I'm seeking"
                      headingId="opportunities-heading"
                    />
                    <OpportunitiesBody items={visibleOpportunities} />
                  </section>
                )
              )}

              {/* Portfolio (section 11, Slice H, ADR 020): self-curated
                  evidence of work. Same lens split as Opportunities — the
                  owner always gets the editor card; visitors (including the
                  owner previewing as visitor, whose fetch already went
                  through the public client via the flipped isOwner) only see
                  a section when at least one public item exists. */}
              {isOwner ? (
                <section aria-labelledby="portfolio-heading" className="scroll-mt-28">
                  <PortfolioCard locale={shortLocale} items={portfolioItems} />
                </section>
              ) : (
                visiblePortfolioItems.length > 0 && (
                  <section aria-labelledby="portfolio-heading" className="scroll-mt-28">
                    <SectionHeader title="Portfolio" headingId="portfolio-heading" />
                    <PortfolioBody items={visiblePortfolioItems} />
                  </section>
                )
              )}

              {/* Purpose section 12 (Slice D): personal values */}
              {renderPurposeSection(PURPOSE_SECTION_VALUES)}

              {/* Purpose sections 13–14 (Slice F): happiness & lifestyle + wishlist & legacy */}
              {renderPurposeSection(PURPOSE_SECTION_LIFESTYLE, true)}
              {renderPurposeSection(PURPOSE_SECTION_WISHLIST, true)}

              {/* SevaPoints — owner only */}
              {isOwner && (
                <div className="border-border space-y-4 border-t pt-6">
                  <div className="bg-surface-raised rounded-2xl p-4 ring-1 ring-black/5">
                    <p className="text-ink-muted text-xs font-semibold">SevaPoints</p>
                    <p className="text-ink mt-1 text-2xl font-bold">
                      {pointsBalance.toLocaleString('en-IN')}
                    </p>
                    <p className="text-ink-muted mt-0.5 text-xs">
                      {inviteStats.joined} invite{inviteStats.joined === 1 ? '' : 's'} accepted
                    </p>
                  </div>

                  {activeRoles.length > 0 && (
                    <div className="bg-surface-raised rounded-2xl p-4 ring-1 ring-black/5">
                      <p className="text-ink-muted mb-2 text-xs font-semibold">Platform roles</p>
                      <ul className="flex flex-wrap gap-1.5">
                        {activeRoles.map((role) => (
                          <li key={role}>
                            <Chip tone="label">{role.replace(/_/g, ' ')}</Chip>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Wall */}
              <section aria-labelledby="wall-heading" className="scroll-mt-28">
                <SectionHeader title="Wall" headingId="wall-heading" />
                <Suspense fallback={<SectionSkeleton />}>
                  <ProfileCommentsLoader
                    profileId={profile.id as string}
                    currentUserId={user?.id ?? null}
                    ownerName={displayName}
                  />
                </Suspense>
              </section>

              {/* Add more sections — owner only (UX spec progressive disclosure) */}
              {isOwner && <AddMoreSectionsSheet options={addMoreSectionOptions} />}
            </div>
          </div>
        </PurposeRevealProvider>
      </div>

      {/* Mobile sticky bar — one page-owned bar (§6.5) */}
      {hasMobileActions && (
        <StickyActionBar>
          {followEl}
          {saveShareEl}
          {editEl}
        </StickyActionBar>
      )}
    </>
  );
}
