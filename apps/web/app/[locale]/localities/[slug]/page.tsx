import { Suspense } from 'react';
import Image from 'next/image';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import {
  PERSONA_KEYS,
  LOCALITY_HUB_VIEWS,
  localityHubView,
  localityLayerLabel,
  localitySlug as localitySlugSchema,
  resolveLocalityHubView,
  type LocalityHubView,
} from '@sevapremi/validators';
import { MapPin, Users } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { getLocalityContent } from '@/lib/locality-content';
import { resolveLocalityBySlug } from '@/lib/localities/resolve-locality';
import {
  countPostsByLocality,
  fetchRecentPostsByLocality,
  type LocalityPost,
} from '@/lib/localities/posts-by-locality';
import {
  fetchTopTagsByLocality,
  type LocalityTagCount,
} from '@/lib/localities/top-tags-by-locality';
import {
  fetchStakeholdersByLocality,
  type LocalityStakeholder,
} from '@/lib/localities/stakeholders-by-locality';
import {
  buildLocalityPlaceJsonLd,
  buildLocalityBreadcrumbJsonLd,
  jsonLdScript,
} from '@/lib/seo/locality-jsonld';
import {
  fetchHubLocalityStats,
  fetchEntityFollowerCount,
  checkUserFollowsEntity,
  fetchChildLocalities,
  fetchLocalityHubMembers,
  fetchLocalityHubCircles,
  fetchLocalityHubMissions,
  fetchLocalityHubEvents,
  fetchLocalityHubLocalCircles,
  fetchLocalityHubOrgs,
  fetchLocalityHubBlueprints,
  type HubLocalityStats,
  type HubMemberRow,
  type HubCircleRow,
  type HubMissionRow,
  type HubEventRow,
  type HubLocalCircleRow,
  type HubOrgRow,
  type ChildLocality,
} from '@/lib/hub/queries';
import { HUBS } from '@/lib/hub/registry';
import { LocalityHubHeader } from '@/components/localities/locality-hub-header';
import {
  LocalityHubTabs,
  type LocalityTabPayload,
} from '@/components/localities/locality-hub-tabs';
import { FollowEntityButton, HubShareBar, HubSection, HubSectionSkeleton } from '@/components/hub';
import { EntityMiniCard, StickyActionBar } from '@sevapremi/ui';
import { track } from '@sevapremi/analytics';
import { hubSearch, type HubSort, type HubSearchResults } from '@/lib/hub/search';
import { HubSearchBox, HubSortChips } from '@/components/hub';
import { AddLocalityDialog } from '@/components/taxonomy/AddLocalityDialog';

export const personas = PERSONA_KEYS;

type PageParams = { locale: string; slug: string };
type SearchParams = { view?: string; q?: string; sort?: string };

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: 'localityHub' });
  const content = getLocalityContent(slug);
  if (!content) {
    return { title: t('meta.notFoundTitle') };
  }
  const canonical = `/${locale}/localities/${slug}`;
  return {
    title: t('meta.title', { label: content.label_en }),
    description: content.description_en,
    alternates: {
      canonical,
      languages: {
        'en-IN': `/en/localities/${slug}`,
      },
    },
    openGraph: {
      title: t('meta.ogTitle', { label: content.label_en }),
      description: content.description_en,
      url: canonical,
      type: 'website',
      locale,
      images: [
        {
          url: `/api/og/locality/${slug}?locale=${locale}`,
          width: 1200,
          height: 630,
          alt: `${content.label_en} on SevaPremi`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('meta.ogTitle', { label: content.label_en }),
      description: content.description_en,
    },
  };
}

function parseView(searchParams: SearchParams): LocalityHubView {
  const parsed = localityHubView.safeParse(searchParams.view);
  return resolveLocalityHubView(parsed.success ? parsed.data : undefined);
}

// ---------------------------------------------------------------------------
// Async section components — each streams independently via Suspense.
// ---------------------------------------------------------------------------

async function LocalityMembersSection({
  localityId,
  slug,
  locale,
  count,
}: {
  localityId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const members = await fetchLocalityHubMembers(localityId);
  if (members.length === 0) return null;
  const cfg = HUBS.locality.sections.find((s) => s.key === 'members')!;
  return (
    <HubSection
      title="Members"
      count={count}
      viewAllHref={`/${locale}${cfg.viewAllHref(slug)}`}
      emptyMessage={cfg.emptyCoaching}
    >
      {members.map((m) => (
        <MemberCard key={m.id} member={m} locale={locale} />
      ))}
    </HubSection>
  );
}

function MemberCard({ member: m, locale }: { member: HubMemberRow; locale: string }) {
  const initials = (m.displayName ?? m.username).charAt(0).toUpperCase();
  return (
    <Link
      href={`/u/${m.username}`}
      locale={locale}
      className="group flex items-center gap-3 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-4 transition hover:border-emerald-300 hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
    >
      {m.avatarUrl ? (
        <Image
          src={m.avatarUrl}
          alt=""
          width={32}
          height={32}
          className="h-8 w-8 shrink-0 rounded-full object-cover"
          aria-hidden="true"
          unoptimized
        />
      ) : (
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700"
          aria-hidden="true"
        >
          {initials}
        </span>
      )}
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-[rgb(var(--foreground))] group-hover:text-emerald-800">
          {m.displayName ?? m.username}
        </p>
        {m.defaultPersona && (
          <p className="truncate text-xs capitalize text-[rgb(var(--muted-foreground))]">
            {m.defaultPersona.replace(/_/g, ' ')}
          </p>
        )}
      </div>
    </Link>
  );
}

async function LocalityCirclesSection({
  localityId,
  slug,
  locale,
  count,
}: {
  localityId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const circles = await fetchLocalityHubCircles(localityId);
  if (circles.length === 0) return null;
  const cfg = HUBS.locality.sections.find((s) => s.key === 'circles')!;
  return (
    <HubSection
      title="Action Circles"
      count={count}
      viewAllHref={`/${locale}${cfg.viewAllHref(slug)}`}
      emptyMessage={cfg.emptyCoaching}
    >
      {circles.map((c) => (
        <EntityMiniCard
          key={c.id}
          variant="circle"
          href={`/${locale}/action-circles/${c.slug}`}
          data={c}
        />
      ))}
    </HubSection>
  );
}

async function LocalityMissionsSection({
  localityId,
  slug,
  locale,
  count,
}: {
  localityId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const missions = await fetchLocalityHubMissions(localityId);
  if (missions.length === 0) return null;
  const cfg = HUBS.locality.sections.find((s) => s.key === 'missions')!;
  return (
    <HubSection
      title="Missions"
      count={count}
      viewAllHref={`/${locale}${cfg.viewAllHref(slug)}`}
      emptyMessage={cfg.emptyCoaching}
    >
      {missions.map((m) => (
        <EntityMiniCard
          key={m.id}
          variant="mission"
          href={`/${locale}/missions/${m.slug}`}
          data={m}
        />
      ))}
    </HubSection>
  );
}

async function LocalityEventsSection({
  localityId,
  slug,
  locale,
  count,
}: {
  localityId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const events = await fetchLocalityHubEvents(localityId);
  if (events.length === 0) return null;
  const cfg = HUBS.locality.sections.find((s) => s.key === 'events')!;
  return (
    <HubSection
      title="Events"
      count={count}
      viewAllHref={`/${locale}${cfg.viewAllHref(slug)}`}
      emptyMessage={cfg.emptyCoaching}
    >
      {events.map((e) => (
        <EntityMiniCard
          key={e.id}
          variant="event"
          href={`/${locale}/sneh-milan/${e.slug}`}
          data={e}
        />
      ))}
    </HubSection>
  );
}

async function LocalityLocalCirclesSection({
  localityId,
  slug,
  locale,
  count,
}: {
  localityId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const circles = await fetchLocalityHubLocalCircles(localityId);
  if (circles.length === 0) return null;
  const cfg = HUBS.locality.sections.find((s) => s.key === 'local_circles')!;
  return (
    <HubSection
      title="Local Circles"
      count={count}
      viewAllHref={`/${locale}${cfg.viewAllHref(slug)}`}
      emptyMessage={cfg.emptyCoaching}
    >
      {circles.map((c) => (
        <LocalCircleCard key={c.id} circle={c} locale={locale} />
      ))}
    </HubSection>
  );
}

function LocalCircleCard({ circle: c, locale }: { circle: HubLocalCircleRow; locale: string }) {
  return (
    <Link
      href={`/local-circles/${c.slug}`}
      locale={locale}
      className="group block rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-4 transition hover:border-emerald-300 hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
    >
      <p className="line-clamp-2 text-sm font-medium text-[rgb(var(--foreground))] group-hover:text-emerald-800">
        {c.name}
      </p>
      <div className="mt-2 flex items-center gap-1 text-xs text-[rgb(var(--muted-foreground))]">
        <Users size={11} aria-hidden="true" />
        {c.memberCount} members
      </div>
    </Link>
  );
}

async function LocalityOrgsSection({
  localityId,
  slug,
  locale,
  count,
}: {
  localityId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const orgs = await fetchLocalityHubOrgs(localityId);
  if (orgs.length === 0) return null;
  const cfg = HUBS.locality.sections.find((s) => s.key === 'orgs')!;
  return (
    <HubSection
      title="Organizations"
      count={count}
      viewAllHref={`/${locale}${cfg.viewAllHref(slug)}`}
      emptyMessage={cfg.emptyCoaching}
    >
      {orgs.map((o) => (
        <EntityMiniCard key={o.id} variant="org" href={`/${locale}/stakeholders`} data={o} />
      ))}
    </HubSection>
  );
}

async function LocalityBlueprintsSection({
  localityId,
  archetype,
  slug,
  locale,
}: {
  localityId: string;
  archetype: string | null;
  slug: string;
  locale: string;
}) {
  const blueprints = await fetchLocalityHubBlueprints(localityId, archetype);
  if (blueprints.length === 0) return null;
  const cfg = HUBS.locality.sections.find((s) => s.key === 'blueprints')!;
  return (
    <HubSection
      title="Solution Blueprints"
      count={blueprints.length}
      viewAllHref={`/${locale}${cfg.viewAllHref(slug)}`}
      emptyMessage={cfg.emptyCoaching}
    >
      {blueprints.map((b) => (
        <EntityMiniCard
          key={b.id}
          variant="blueprint"
          href={`/${locale}/solution-blueprints/${b.slug}`}
          data={b}
        />
      ))}
    </HubSection>
  );
}

// ---------------------------------------------------------------------------
// Search helpers
// ---------------------------------------------------------------------------

function LocalityZeroResult({
  q,
  slug,
  locale,
  hubBasePath,
}: {
  q: string;
  slug: string;
  locale: string;
  hubBasePath: string;
}) {
  return (
    <section className="border-b border-[rgb(var(--border))]">
      <div className="mx-auto max-w-5xl px-4 py-12 text-center sm:px-6 lg:px-8">
        <p className="mb-2 text-lg font-semibold text-[rgb(var(--foreground))]">
          No results for &ldquo;{q}&rdquo; in this locality
        </p>
        <p className="mb-6 text-sm text-[rgb(var(--muted-foreground))]">
          Be the first to add something here — or follow this locality to stay updated.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <AddLocalityDialog prefillName={q} />
          <Link
            href={hubBasePath as never}
            className="inline-flex min-h-[44px] items-center rounded-full border border-[rgb(var(--border))] px-5 py-2.5 text-sm font-medium hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            ← Back to all
          </Link>
        </div>
      </div>
    </section>
  );
}

function LocalityProblemCard({
  problem: p,
  locale,
}: {
  problem: import('@/lib/hub/queries').HubProblemRow;
  locale: string;
}) {
  return (
    <Link
      href={`/problems/${p.slug}`}
      locale={locale}
      className="group block rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-4 transition hover:border-emerald-300 hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
    >
      <p className="line-clamp-2 text-sm font-medium text-[rgb(var(--foreground))] group-hover:text-emerald-800">
        {p.title}
      </p>
      {p.excerpt && (
        <p className="mt-1 line-clamp-2 text-xs text-[rgb(var(--muted-foreground))]">{p.excerpt}</p>
      )}
    </Link>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function LocalityHubPage({
  params,
  searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ locale, slug: rawSlug }, sp] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  const parsedSlug = localitySlugSchema.safeParse(rawSlug);
  if (!parsedSlug.success) notFound();
  const slug = parsedSlug.data;

  const t = await getTranslations({ locale, namespace: 'localityHub' });

  const content = getLocalityContent(slug);
  if (!content) notFound();

  const active = parseView(sp);
  const q = (sp.q ?? '').trim();
  const activeSort: HubSort =
    sp.sort === 'active' ? 'active' : sp.sort === 'top' ? 'top' : 'recent';
  const isSearching = q.length >= 2;

  const resolved = await resolveLocalityBySlug(slug);

  const breadcrumbLabels = content.breadcrumb_en
    .map((c) => c.label_en.toLowerCase())
    .filter((l) => l !== 'india');

  // All page-level fetches run in parallel. Hub stats / follow / children are
  // gated on resolved being present; stakeholders uses a breadcrumb fallback.
  const [
    topics,
    recentPosts,
    stakeholders,
    totalPostCount,
    hubStats,
    followerCount,
    isFollowing,
    childLocalities,
    searchResults,
  ] = await Promise.all([
    resolved ? fetchTopTagsByLocality(resolved.id, 8) : Promise.resolve([] as LocalityTagCount[]),
    resolved
      ? fetchRecentPostsByLocality(resolved.id, locale, 12)
      : Promise.resolve([] as LocalityPost[]),
    fetchStakeholdersByLocality(
      {
        locality_id: resolved?.id ?? null,
        city_slug: slug,
        breadcrumb_labels: breadcrumbLabels,
      },
      12,
    ),
    resolved ? countPostsByLocality(resolved.id) : Promise.resolve(0),
    resolved
      ? fetchHubLocalityStats(resolved.id)
      : Promise.resolve(null as HubLocalityStats | null),
    resolved ? fetchEntityFollowerCount('locality', resolved.id) : Promise.resolve(0),
    resolved ? checkUserFollowsEntity('locality', resolved.id) : Promise.resolve(false),
    resolved ? fetchChildLocalities(resolved.id) : Promise.resolve([] as ChildLocality[]),
    isSearching && resolved
      ? hubSearch('locality', resolved.id, q, { sort: activeSort })
      : Promise.resolve(null as HubSearchResults | null),
  ]);

  const counts: Record<LocalityHubView, number> = {
    topics: topics.length,
    recent: totalPostCount,
    stakeholders: stakeholders.length,
  };

  const payload: LocalityTabPayload = {
    topics,
    recent: recentPosts,
    stakeholders,
  };

  const jsonLdInput = {
    slug,
    label: content.label_en,
    description: content.description_en,
    layer: content.layer,
    breadcrumb: content.breadcrumb_en.map((c) => ({ label: c.label_en, slug: c.slug })),
    locale,
  };
  const placeJsonLd = buildLocalityPlaceJsonLd(jsonLdInput);
  const breadcrumbJsonLd = buildLocalityBreadcrumbJsonLd(jsonLdInput);

  const shareUrl = `${baseUrl}/${locale}/localities/${slug}`;
  const shareTitle = `${content.label_en} on SevaPremi`;

  const hubBasePath = `/${locale}/localities/${slug}`;

  void track({
    event: 'hub_viewed',
    entity_type: 'locality',
    entity_id: slug,
    stage: 'view',
    locale,
    viewer_personas: [],
  });

  if (isSearching) {
    void track({
      event: 'hub_search',
      entity_type: 'locality',
      entity_id: slug,
      stage: (searchResults?.total ?? 0) > 0 ? 'hit' : 'zero',
      locale,
      viewer_personas: [],
      kind: 'locality',
      has_results: (searchResults?.total ?? 0) > 0,
    });
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(placeJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbJsonLd) }}
      />

      <LocalityHubHeader
        slug={slug}
        label={content.label_en}
        oneLiner={content.one_liner_en}
        layer={content.layer}
        layerLabel={localityLayerLabel(content.layer)}
        breadcrumb={content.breadcrumb_en}
        reportCtaLabel={t('header.reportCta', { label: content.label_en })}
        saathiCtaLabel={t('header.saathiCta', { label: content.label_en })}
        browseAllLabel={t('header.browseAll')}
        breadcrumbAriaLabel={t('aria.breadcrumb')}
        classificationMetadata={resolved?.metadata}
        classificationArchetype={resolved?.archetype ?? null}
      />

      {/* Follow / Share row — hub framework */}
      {resolved && (
        <div className="border-b border-[rgb(var(--border))] bg-[rgb(var(--background))]">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
            {followerCount > 0 && (
              <span className="flex items-center gap-1 text-xs text-[rgb(var(--muted-foreground))]">
                <Users size={12} aria-hidden="true" />
                {followerCount.toLocaleString('en-IN')}{' '}
                {followerCount === 1 ? 'follower' : 'followers'}
              </span>
            )}
            <FollowEntityButton
              entityType="locality"
              entityId={resolved.id}
              entitySlug={slug}
              initialFollowing={isFollowing}
            />
            <HubShareBar
              url={shareUrl}
              title={shareTitle}
              entityType="locality"
              entitySlug={slug}
            />
          </div>
        </div>
      )}

      {/* Search strip */}
      {resolved && (
        <div className="border-b border-[rgb(var(--border))] bg-[rgb(var(--background))]">
          <div className="mx-auto max-w-5xl px-4 py-3 sm:px-6 lg:px-8">
            <HubSearchBox initialQ={q} />
          </div>
        </div>
      )}

      {/* Editorial About / Challenges */}
      <section className="border-b border-gray-100">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8">
          <div>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-500">
              {t('about.heading')}
            </h2>
            <p className="text-base leading-relaxed text-gray-700">{content.description_en}</p>
            <p className="mt-3 text-xs text-gray-400">{t('about.editorial')}</p>
          </div>
          <div>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-500">
              {t('challenges.heading')}
            </h2>
            <ul className="space-y-3">
              {content.challenges_en.map((c, i) => (
                <li
                  key={i}
                  className="border-l-2 border-emerald-300 pl-4 text-sm leading-relaxed text-gray-700"
                >
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Child-locality navigation chips */}
      {childLocalities.length > 0 && (
        <div className="border-b border-gray-100 bg-gray-50">
          <div className="mx-auto max-w-5xl px-4 py-4 sm:px-6 lg:px-8">
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-gray-500">
              Areas in {content.label_en}
            </p>
            <div
              className="flex flex-wrap gap-2"
              role="list"
              aria-label={`Areas within ${content.label_en}`}
            >
              {childLocalities.map((child) => (
                <Link
                  key={child.id}
                  href={`/localities/${child.slug}`}
                  locale={locale}
                  role="listitem"
                  className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                >
                  <MapPin className="h-3 w-3 text-gray-400" aria-hidden="true" />
                  {child.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Search mode OR normal mode ── */}
      {isSearching && searchResults ? (
        <>
          {/* Sort strip */}
          <div className="border-b border-[rgb(var(--border))]">
            <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
              <HubSortChips basePath={hubBasePath} activeSort={activeSort} preserveParams={{ q }} />
            </div>
          </div>

          {searchResults.total === 0 ? (
            <LocalityZeroResult q={q} slug={slug} locale={locale} hubBasePath={hubBasePath} />
          ) : (
            <>
              {searchResults.members.count > 0 && (
                <HubSection
                  title="Members"
                  count={searchResults.members.count}
                  viewAllHref={`/${locale}${HUBS.locality.sections.find((s) => s.key === 'members')!.viewAllHref(slug)}`}
                  emptyMessage=""
                >
                  {searchResults.members.rows.map((m) => (
                    <MemberCard key={m.id} member={m} locale={locale} />
                  ))}
                </HubSection>
              )}
              {searchResults.problems.count > 0 && (
                <HubSection
                  title="Problems & Posts"
                  count={searchResults.problems.count}
                  viewAllHref={`/${locale}/localities/${slug}`}
                  emptyMessage=""
                >
                  {searchResults.problems.rows.map((p) => (
                    <LocalityProblemCard key={p.id} problem={p} locale={locale} />
                  ))}
                </HubSection>
              )}
              {searchResults.circles.count > 0 && (
                <HubSection
                  title="Action Circles"
                  count={searchResults.circles.count}
                  viewAllHref={`/${locale}${HUBS.locality.sections.find((s) => s.key === 'circles')!.viewAllHref(slug)}`}
                  emptyMessage=""
                >
                  {searchResults.circles.rows.map((c) => (
                    <EntityMiniCard
                      key={c.id}
                      variant="circle"
                      href={`/${locale}/action-circles/${c.slug}`}
                      data={c}
                    />
                  ))}
                </HubSection>
              )}
              {searchResults.missions.count > 0 && (
                <HubSection
                  title="Missions"
                  count={searchResults.missions.count}
                  viewAllHref={`/${locale}${HUBS.locality.sections.find((s) => s.key === 'missions')!.viewAllHref(slug)}`}
                  emptyMessage=""
                >
                  {searchResults.missions.rows.map((m) => (
                    <EntityMiniCard
                      key={m.id}
                      variant="mission"
                      href={`/${locale}/missions/${m.slug}`}
                      data={m}
                    />
                  ))}
                </HubSection>
              )}
              {searchResults.events.count > 0 && (
                <HubSection
                  title="Events"
                  count={searchResults.events.count}
                  viewAllHref={`/${locale}${HUBS.locality.sections.find((s) => s.key === 'events')!.viewAllHref(slug)}`}
                  emptyMessage=""
                >
                  {searchResults.events.rows.map((e) => (
                    <EntityMiniCard
                      key={e.id}
                      variant="event"
                      href={`/${locale}/sneh-milan/${e.slug}`}
                      data={e}
                    />
                  ))}
                </HubSection>
              )}
              {searchResults.orgs.count > 0 && (
                <HubSection
                  title="Organizations"
                  count={searchResults.orgs.count}
                  viewAllHref={`/${locale}${HUBS.locality.sections.find((s) => s.key === 'orgs')!.viewAllHref(slug)}`}
                  emptyMessage=""
                >
                  {searchResults.orgs.rows.map((o) => (
                    <EntityMiniCard
                      key={o.id}
                      variant="org"
                      href={`/${locale}/stakeholders`}
                      data={o}
                    />
                  ))}
                </HubSection>
              )}
            </>
          )}
        </>
      ) : (
        <>
          {/* Scope tabs — problems / topics / stakeholders */}
          <LocalityHubTabs
            slug={slug}
            active={active}
            counts={counts}
            payload={payload}
            locale={locale}
            labels={{
              tabs: {
                topics: t('tabs.topics'),
                recent: t('tabs.recent'),
                stakeholders: t('tabs.stakeholders'),
              },
              empty: {
                topics: t('empty.topics', { label: content.label_en }),
                recent: t('empty.recent', { label: content.label_en }),
                stakeholders: t('empty.stakeholders', { label: content.label_en }),
              },
              reportCta: t('header.reportCta', { label: content.label_en }),
              viewAllPosts: (count) => t('tabs.viewAllPosts', { count }),
              viewAllStakeholders: t('tabs.viewAllStakeholders'),
              topicCount: (count) => t('tabs.topicCount', { count }),
              tabsAriaLabel: t('aria.tabs'),
            }}
          />

          {/* Hub sections — stream independently; only when locality resolved */}
          {resolved && hubStats && hubStats.memberCount > 0 && (
            <Suspense fallback={<HubSectionSkeleton title="Members" />}>
              <LocalityMembersSection
                localityId={resolved.id}
                slug={slug}
                locale={locale}
                count={hubStats.memberCount}
              />
            </Suspense>
          )}

          {resolved && hubStats && hubStats.circleCount > 0 && (
            <Suspense fallback={<HubSectionSkeleton title="Action Circles" />}>
              <LocalityCirclesSection
                localityId={resolved.id}
                slug={slug}
                locale={locale}
                count={hubStats.circleCount}
              />
            </Suspense>
          )}

          {resolved && hubStats && hubStats.missionCount > 0 && (
            <Suspense fallback={<HubSectionSkeleton title="Missions" />}>
              <LocalityMissionsSection
                localityId={resolved.id}
                slug={slug}
                locale={locale}
                count={hubStats.missionCount}
              />
            </Suspense>
          )}

          {resolved && hubStats && hubStats.eventCount > 0 && (
            <Suspense fallback={<HubSectionSkeleton title="Events" />}>
              <LocalityEventsSection
                localityId={resolved.id}
                slug={slug}
                locale={locale}
                count={hubStats.eventCount}
              />
            </Suspense>
          )}

          {resolved && hubStats && hubStats.localCircleCount > 0 && (
            <Suspense fallback={<HubSectionSkeleton title="Local Circles" />}>
              <LocalityLocalCirclesSection
                localityId={resolved.id}
                slug={slug}
                locale={locale}
                count={hubStats.localCircleCount}
              />
            </Suspense>
          )}

          {resolved && hubStats && hubStats.orgCount > 0 && (
            <Suspense fallback={<HubSectionSkeleton title="Organizations" />}>
              <LocalityOrgsSection
                localityId={resolved.id}
                slug={slug}
                locale={locale}
                count={hubStats.orgCount}
              />
            </Suspense>
          )}

          {/* No pre-fetched count gate here (unlike the sections above) — the
              own-locality + sibling-archetype blend can't be counted cheaply
              without running the section's own query, so it self-gates via
              its `blueprints.length === 0` check instead. */}
          {resolved && (
            <Suspense fallback={<HubSectionSkeleton title="Solution Blueprints" />}>
              <LocalityBlueprintsSection
                localityId={resolved.id}
                archetype={resolved.archetype}
                slug={slug}
                locale={locale}
              />
            </Suspense>
          )}
        </>
      )}

      <section className="border-t border-gray-100 bg-gray-50">
        <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6 lg:px-8">
          <h2 className="mb-2 text-xl font-bold tracking-tight text-gray-900">
            {t('saathiPanel.title', { label: content.label_en })}
          </h2>
          <p className="mx-auto mb-6 max-w-prose text-sm text-gray-600">{t('saathiPanel.body')}</p>
          <Link
            href={{ pathname: '/be-a-sevapremi-saathi', query: { locality: slug } }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            {t('saathiPanel.cta', { label: content.label_en })}
          </Link>
        </div>
      </section>

      {/* Mobile sticky bar — Follow + Share */}
      {resolved && (
        <StickyActionBar>
          <FollowEntityButton
            entityType="locality"
            entityId={resolved.id}
            entitySlug={slug}
            initialFollowing={isFollowing}
          />
          <HubShareBar url={shareUrl} title={shareTitle} entityType="locality" entitySlug={slug} />
        </StickyActionBar>
      )}
    </>
  );
}

// No `revalidate` (ISR): this page reads per-request auth cookies via
// checkUserFollowsEntity()'s Supabase session lookup to show personalised
// Follow state, which is fundamentally incompatible with time-based static
// caching — Next.js throws DYNAMIC_SERVER_USAGE if both are declared.
export const dynamic = 'force-dynamic';

export async function generateStaticParams() {
  return [];
}

export const _supportedViews = LOCALITY_HUB_VIEWS;
export const _baseUrlForTests = baseUrl;
