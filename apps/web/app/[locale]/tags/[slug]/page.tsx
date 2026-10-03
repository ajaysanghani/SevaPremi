import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import {
  PERSONA_KEYS,
  TAG_HUB_SCOPES,
  resolveDefaultView,
  tagHubScope,
  tagHubView,
  type TagHubScope,
  type TagHubView,
} from '@sevapremi/validators';
import { Hash, Users } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { getSelectedLocation } from '@/lib/location-cookie';
import { POPULAR_TAGS, type PopularTag } from '@/lib/popular-tags';
import { getTagContent } from '@/lib/tag-content';
import { iconForTag } from '@/lib/tags/category-icon';
import { countTaggedPostsByScope, fetchTaggedPostsByScope } from '@/lib/tags/posts-by-scope';
import type { ViewerLocation } from '@/lib/tags/scope';
import { buildTagDefinedTermJsonLd, jsonLdScript } from '@/lib/seo/tag-jsonld';
import { TagHubHeader } from '@/components/tags/tag-hub-header';
import { TagHubTabs, type TabData } from '@/components/tags/tag-hub-tabs';
import { FollowEntityButton, HubShareBar, HubSection, HubSectionSkeleton } from '@/components/hub';
import { EntityMiniCard, StickyActionBar } from '@sevapremi/ui';
import {
  fetchTagEntityId,
  fetchHubTagStats,
  fetchEntityFollowerCount,
  checkUserFollowsEntity,
  fetchTagHubCircles,
  fetchTagHubMissions,
  fetchTagHubEvents,
  fetchTagHubOrgs,
} from '@/lib/hub/queries';
import { HUBS } from '@/lib/hub/registry';
import { track } from '@sevapremi/analytics';
import { hubSearch, type HubSort, type HubSearchResults } from '@/lib/hub/search';
import { HubSearchBox, HubSortChips } from '@/components/hub';
import { AddTagDialog } from '@/components/taxonomy/AddTagDialog';

export const personas = PERSONA_KEYS;

type PageParams = { locale: string; slug: string };
type SearchParams = { tab?: string; view?: string; q?: string; sort?: string };

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

type RegistryRow = {
  canonical_tag: string;
  display_label_i18n: Record<string, string>;
  category: string | null;
  status: string;
  usage_count: number;
};

async function fetchRegistryRow(slug: string): Promise<RegistryRow | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('tag_registry')
      .select('canonical_tag, display_label_i18n, category, status, usage_count')
      .eq('canonical_tag', slug)
      .maybeSingle();
    if (error || !data) return null;
    return data as RegistryRow;
  } catch {
    return null;
  }
}

function fallbackPopularTag(slug: string): PopularTag | null {
  return POPULAR_TAGS.find((t) => t.slug === slug) ?? null;
}

function resolveLabel(row: RegistryRow | null, slug: string, locale: string): string {
  const dict = row?.display_label_i18n ?? {};
  return (
    dict[locale] ?? dict.en ?? row?.canonical_tag ?? slug.charAt(0).toUpperCase() + slug.slice(1)
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: 'tagHub' });
  const row = await fetchRegistryRow(slug);
  const popular = fallbackPopularTag(slug);
  if (!row && !popular) {
    return { title: t('meta.notFoundTitle') };
  }
  const label = resolveLabel(row, slug, locale);
  const content = getTagContent(slug);
  const description = content?.description_en ?? t('meta.fallbackDescription', { slug });

  const canonical = `/${locale}/tags/${slug}`;
  return {
    title: t('meta.title', { slug, label }),
    description,
    alternates: {
      canonical,
      languages: {
        'en-IN': `/en/tags/${slug}`,
      },
    },
    openGraph: {
      title: t('meta.ogTitle', { slug }),
      description,
      url: canonical,
      type: 'website',
      locale,
      images: [
        {
          url: `/api/og/tag/${slug}?locale=${locale}`,
          width: 1200,
          height: 630,
          alt: `#${slug} on SevaPremi`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('meta.ogTitle', { slug }),
      description,
    },
  };
}

async function buildViewerLocation(): Promise<ViewerLocation> {
  const cookie = await getSelectedLocation();
  return {
    primary_locality_id: null,
    lat: cookie?.lat ?? null,
    lng: cookie?.lng ?? null,
  };
}

function parseTabAndView(
  searchParams: SearchParams,
  hasViewerLocation: boolean,
): { scope: TagHubScope; view: TagHubView } {
  const parsedScope = tagHubScope.safeParse(searchParams.tab);
  const scope: TagHubScope = parsedScope.success
    ? parsedScope.data
    : hasViewerLocation
      ? 'cluster'
      : 'pan-india';
  const parsedView = tagHubView.safeParse(searchParams.view);
  const view = resolveDefaultView(scope, parsedView.success ? parsedView.data : undefined);
  return { scope, view };
}

// ---------------------------------------------------------------------------
// Async section components — each streams independently via its own Suspense.
// ---------------------------------------------------------------------------

async function TagCirclesSection({
  tagId,
  slug,
  locale,
  count,
}: {
  tagId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const circles = await fetchTagHubCircles(tagId);
  if (circles.length === 0) return null;
  const cfg = HUBS.tag.sections.find((s) => s.key === 'circles')!;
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

async function TagMissionsSection({
  tagId,
  slug,
  locale,
  count,
}: {
  tagId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const missions = await fetchTagHubMissions(tagId);
  if (missions.length === 0) return null;
  const cfg = HUBS.tag.sections.find((s) => s.key === 'missions')!;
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

async function TagEventsSection({
  tagId,
  slug,
  locale,
  count,
}: {
  tagId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const events = await fetchTagHubEvents(tagId);
  if (events.length === 0) return null;
  const cfg = HUBS.tag.sections.find((s) => s.key === 'events')!;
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

async function TagOrgsSection({
  tagId,
  slug,
  locale,
  count,
}: {
  tagId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const orgs = await fetchTagHubOrgs(tagId);
  if (orgs.length === 0) return null;
  const cfg = HUBS.tag.sections.find((s) => s.key === 'orgs')!;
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

// ---------------------------------------------------------------------------
// Search helpers
// ---------------------------------------------------------------------------

function TagZeroResult({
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
          No results for &ldquo;{q}&rdquo; tagged #{slug}
        </p>
        <p className="mb-6 text-sm text-[rgb(var(--muted-foreground))]">
          Be the first to add something here — or follow this tag to stay updated.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <AddTagDialog prefillLabel={q} />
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

function TagProblemCard({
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

export default async function TagHubPage({
  params,
  searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ locale, slug }, sp] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'tagHub' });
  const tCats = await getTranslations({ locale, namespace: 'tags.categories' });

  const row = await fetchRegistryRow(slug);
  const popular = fallbackPopularTag(slug);
  if (!row && !popular) notFound();

  const category = row?.category ?? popular?.category ?? null;
  const label = resolveLabel(row, slug, locale);
  const usageCount = row?.usage_count ?? 0;
  const Icon = iconForTag(slug, category);
  const content = getTagContent(slug);

  const viewer = await buildViewerLocation();
  const hasViewerLocation = viewer.lat != null && viewer.lng != null;
  const active = parseTabAndView(sp, hasViewerLocation);

  const q = (sp.q ?? '').trim();
  const activeSort: HubSort =
    sp.sort === 'active' ? 'active' : sp.sort === 'top' ? 'top' : 'recent';
  const isSearching = q.length >= 2;

  // Resolve tag UUID for follow/stats/entity_tags lookups.
  const tagId = await fetchTagEntityId(slug);

  // Hub stats + follow state + search results — parallel, gated on tagId.
  const [hubStats, followerCount, isFollowing, searchResults] = tagId
    ? await Promise.all([
        fetchHubTagStats(tagId),
        fetchEntityFollowerCount('tag', tagId),
        checkUserFollowsEntity('tag', tagId),
        isSearching
          ? hubSearch('tag', tagId, q, { sort: activeSort })
          : Promise.resolve(null as HubSearchResults | null),
      ])
    : [null, 0, false, null];

  const tabs: Record<TagHubScope, TabData> = {
    cluster: {
      scope: 'cluster',
      view: active.scope === 'cluster' ? active.view : resolveDefaultView('cluster', undefined),
      count: 0,
      posts: [],
      emptyReason: null,
    },
    district: {
      scope: 'district',
      view: active.scope === 'district' ? active.view : resolveDefaultView('district', undefined),
      count: 0,
      posts: [],
      emptyReason: null,
    },
    'pan-india': {
      scope: 'pan-india',
      view: active.scope === 'pan-india' ? active.view : resolveDefaultView('pan-india', undefined),
      count: 0,
      posts: [],
      emptyReason: null,
    },
  };

  await Promise.all(
    TAG_HUB_SCOPES.map(async (scope) => {
      const td = tabs[scope];
      const cnt = await countTaggedPostsByScope(slug, scope, td.view, viewer);
      td.count = cnt;
      if (scope === active.scope) {
        td.posts = await fetchTaggedPostsByScope(slug, scope, td.view, viewer, locale, 6);
        if (cnt === 0 && scope === 'cluster' && !hasViewerLocation) {
          td.emptyReason = 'no-radius';
        } else if (cnt === 0 && scope === 'cluster' && td.view === 'locality') {
          td.emptyReason = viewer.primary_locality_id ? null : 'no-viewer-locality';
        }
      }
    }),
  );

  const relatedTags = category
    ? POPULAR_TAGS.filter((p) => p.category === category && p.slug !== slug).slice(0, 6)
    : [];

  const jsonLd = buildTagDefinedTermJsonLd({
    slug,
    label,
    description: content?.description_en ?? null,
    category,
    locale,
  });

  const shareUrl = `${baseUrl}/${locale}/tags/${slug}`;
  const shareTitle = `#${slug} on SevaPremi`;

  const hubBasePath = `/${locale}/tags/${slug}`;

  // Fire-and-forget analytics — hub_viewed
  void track({
    event: 'hub_viewed',
    entity_type: 'tag',
    entity_id: slug,
    stage: 'view',
    locale,
    viewer_personas: [],
  });

  if (isSearching) {
    void track({
      event: 'hub_search',
      entity_type: 'tag',
      entity_id: slug,
      stage: (searchResults?.total ?? 0) > 0 ? 'hit' : 'zero',
      locale,
      viewer_personas: [],
      kind: 'tag',
      has_results: (searchResults?.total ?? 0) > 0,
    });
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }}
      />

      {/* Existing tag header — unchanged */}
      <TagHubHeader
        slug={slug}
        label={label}
        category={category}
        categoryLabel={category ? tCats(category as never) : null}
        usageCount={usageCount}
        Icon={Icon}
        reportCtaLabel={t('header.reportCta', { slug })}
        browseAllLabel={t('header.browseAll')}
        countLabel={
          row ? t('header.activeCount', { count: usageCount }) : t('header.curatedFallback')
        }
      />

      {/* Follow / Share row — added by hub framework */}
      {tagId && (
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
              entityType="tag"
              entityId={tagId}
              entitySlug={slug}
              initialFollowing={isFollowing}
            />
            <HubShareBar url={shareUrl} title={shareTitle} entityType="tag" entitySlug={slug} />
          </div>
        </div>
      )}

      {/* Search strip */}
      {tagId && (
        <div className="border-b border-[rgb(var(--border))] bg-[rgb(var(--background))]">
          <div className="mx-auto max-w-5xl px-4 py-3 sm:px-6 lg:px-8">
            <HubSearchBox initialQ={q} />
          </div>
        </div>
      )}

      {/* Editorial About / Challenges — unchanged */}
      {content && (
        <section className="border-b border-gray-100">
          <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8">
            <div>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-500">
                {t('about.heading')}
              </h2>
              <p className="text-base leading-relaxed text-gray-700">{content.description_en}</p>
              <p className="mt-3 text-xs text-gray-400">{t('about.autoPopulated')}</p>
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
            <TagZeroResult q={q} slug={slug} locale={locale} hubBasePath={hubBasePath} />
          ) : (
            <>
              {searchResults.problems.count > 0 && (
                <HubSection
                  title="Problems & Posts"
                  count={searchResults.problems.count}
                  viewAllHref={`/${locale}/tags/${slug}`}
                  emptyMessage=""
                >
                  {searchResults.problems.rows.map((p) => (
                    <TagProblemCard key={p.id} problem={p} locale={locale} />
                  ))}
                </HubSection>
              )}
              {searchResults.circles.count > 0 && (
                <HubSection
                  title="Action Circles"
                  count={searchResults.circles.count}
                  viewAllHref={`/${locale}${HUBS.tag.sections.find((s) => s.key === 'circles')!.viewAllHref(slug)}`}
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
                  viewAllHref={`/${locale}${HUBS.tag.sections.find((s) => s.key === 'missions')!.viewAllHref(slug)}`}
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
                  viewAllHref={`/${locale}${HUBS.tag.sections.find((s) => s.key === 'events')!.viewAllHref(slug)}`}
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
                  viewAllHref={`/${locale}${HUBS.tag.sections.find((s) => s.key === 'orgs')!.viewAllHref(slug)}`}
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
          {/* Scope tabs (problems) */}
          <TagHubTabs
            slug={slug}
            active={active}
            tabsData={tabs}
            locale={locale}
            labels={{
              tabs: {
                cluster: t('tabs.cluster'),
                district: t('tabs.district'),
                'pan-india': t('tabs.panIndia'),
              },
              views: {
                'my-area': t('subFilters.myArea'),
                locality: t('subFilters.locality'),
                region: t('subFilters.region'),
                city: t('subFilters.city'),
                state: t('subFilters.state'),
                zone: t('subFilters.zone'),
              },
              viewAll: (count) => t('tabs.viewAll', { count }),
              setLocality: t('empty.setLocality'),
              setLocalityCta: t('empty.setLocalityCta'),
              empty: (scope, view) =>
                t(`empty.${scope}.${view}` as Parameters<typeof t>[0], { slug }),
              emptyCta: t('empty.cta', { slug }),
            }}
          />

          {/* Hub sections — stream independently; only rendered when tagId is known */}
          {tagId && hubStats && hubStats.circleCount > 0 && (
            <Suspense fallback={<HubSectionSkeleton title="Action Circles" />}>
              <TagCirclesSection
                tagId={tagId}
                slug={slug}
                locale={locale}
                count={hubStats.circleCount}
              />
            </Suspense>
          )}

          {tagId && hubStats && hubStats.missionCount > 0 && (
            <Suspense fallback={<HubSectionSkeleton title="Missions" />}>
              <TagMissionsSection
                tagId={tagId}
                slug={slug}
                locale={locale}
                count={hubStats.missionCount}
              />
            </Suspense>
          )}

          {tagId && hubStats && hubStats.eventCount > 0 && (
            <Suspense fallback={<HubSectionSkeleton title="Events" />}>
              <TagEventsSection
                tagId={tagId}
                slug={slug}
                locale={locale}
                count={hubStats.eventCount}
              />
            </Suspense>
          )}

          {tagId && hubStats && hubStats.orgCount > 0 && (
            <Suspense fallback={<HubSectionSkeleton title="Organizations" />}>
              <TagOrgsSection tagId={tagId} slug={slug} locale={locale} count={hubStats.orgCount} />
            </Suspense>
          )}
        </>
      )}

      {/* Related tags — unchanged */}
      {relatedTags.length > 0 && (
        <section className="border-t border-gray-100 bg-gray-50">
          <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-gray-500">
              {t('related.heading')}
            </h2>
            <ul className="flex flex-wrap gap-2">
              {relatedTags.map((rt) => (
                <li key={rt.slug}>
                  <Link
                    href={`/tags/${rt.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-800 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                  >
                    <Hash className="h-3 w-3 text-gray-400" aria-hidden="true" />
                    {rt.slug}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Tag editor section — unchanged */}
      <section className="border-t border-gray-100">
        <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6 lg:px-8">
          <h2 className="mb-2 text-xl font-bold tracking-tight text-gray-900">
            {t('tagEditor.title')}
          </h2>
          <p className="mx-auto mb-6 max-w-prose text-sm text-gray-600">{t('tagEditor.body')}</p>
          <Link
            href={{
              pathname: '/help/feature-requests',
              query: { type: 'tag-editor', tag: slug },
            }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            {t('tagEditor.cta', { slug })}
          </Link>
        </div>
      </section>

      {/* Mobile sticky bar — Follow + Share */}
      {tagId && (
        <StickyActionBar>
          <FollowEntityButton
            entityType="tag"
            entityId={tagId}
            entitySlug={slug}
            initialFollowing={isFollowing}
          />
          <HubShareBar url={shareUrl} title={shareTitle} entityType="tag" entitySlug={slug} />
        </StickyActionBar>
      )}
    </>
  );
}

export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}

export const _baseUrlForTests = baseUrl;
