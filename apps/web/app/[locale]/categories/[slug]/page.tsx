import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { Hash, Tag } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { getCategoryContent } from '@/lib/category-content';
import {
  buildCategoryDefinedTermJsonLd,
  buildCategoryBreadcrumbJsonLd,
  jsonLdScript,
} from '@/lib/seo/category-jsonld';
import {
  fetchCategoryEntityId,
  fetchHubCategoryStats,
  fetchEntityFollowerCount,
  checkUserFollowsEntity,
  fetchSubCategories,
  fetchCategoryHubProblems,
  fetchCategoryHubMissions,
  fetchCategoryHubCircles,
  fetchCategoryHubEvents,
  fetchCategoryHubOrgs,
  fetchCategoryHubTopTags,
  type HubProblemRow,
  type HubMissionRow,
  type HubCircleRow,
  type HubEventRow,
  type HubOrgRow,
  type HubCategoryStats,
  type HubTopTag,
  type SubCategory,
} from '@/lib/hub/queries';
import { HUBS } from '@/lib/hub/registry';
import { hubSearch, type HubSort } from '@/lib/hub/search';
import { HubShell } from '@/components/hub/HubShell';
import { HubSection, HubSectionSkeleton } from '@/components/hub/HubSection';
import { HubSortChips } from '@/components/hub/HubSortChips';
import { EntityMiniCard, StickyActionBar } from '@sevapremi/ui';
import { FollowEntityButton, HubShareBar } from '@/components/hub';
import { AddTagDialog, AddCategoryDialog } from '@/components/taxonomy';
import { track } from '@sevapremi/analytics';

export const personas = PERSONA_KEYS;

export const revalidate = 300;

type PageParams = { locale: string; slug: string };
type SearchParams = { q?: string; sort?: string };

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const content = getCategoryContent(slug);
  const label =
    content?.label_en ?? slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ');
  const description =
    content?.description_en ??
    `Explore civic problems, missions, and action circles in the ${label} category on SevaPremi.`;

  const canonical = `/${locale}/categories/${slug}`;
  return {
    title: `${label} — Civic Category | SevaPremi`,
    description,
    alternates: {
      canonical,
      languages: { 'en-IN': `/en/categories/${slug}` },
    },
    openGraph: {
      title: `${label} on SevaPremi`,
      description,
      url: canonical,
      type: 'website',
      locale,
      images: [
        {
          url: `/api/og/category/${slug}`,
          width: 1200,
          height: 630,
          alt: `${label} category on SevaPremi`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${label} on SevaPremi`,
      description,
    },
  };
}

export async function generateStaticParams() {
  return [];
}

// ---------------------------------------------------------------------------
// Async section components — each streams independently via Suspense.
// ---------------------------------------------------------------------------

async function CategoryProblemsSection({
  categoryId,
  slug,
  locale,
  count,
}: {
  categoryId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const problems = await fetchCategoryHubProblems(categoryId);
  const cfg = HUBS.category.sections.find((s) => s.key === 'problems')!;
  return (
    <HubSection
      title="Problems & Posts"
      count={count}
      viewAllHref={`/${locale}${cfg.viewAllHref(slug)}`}
      emptyMessage={cfg.emptyCoaching}
      emptyCtaLabel="Report the first problem"
      emptyCtaHref={`/${locale}/problems/new?category=${slug}`}
    >
      {problems.map((p) => (
        <ProblemCard key={p.id} problem={p} locale={locale} />
      ))}
    </HubSection>
  );
}

function ProblemCard({ problem: p, locale }: { problem: HubProblemRow; locale: string }) {
  return (
    <Link
      href={`/problems/${p.slug}`}
      locale={locale}
      className="group block rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-4 transition hover:border-emerald-300 hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
    >
      <p className="line-clamp-2 text-sm font-medium text-[rgb(var(--foreground))] group-hover:text-emerald-800">
        {p.title ?? 'Untitled problem'}
      </p>
      {p.localityName && (
        <p className="mt-1 truncate text-xs text-[rgb(var(--muted-foreground))]">
          {p.localityName}
        </p>
      )}
      <div className="mt-2 flex items-center gap-3 text-xs text-[rgb(var(--muted-foreground))]">
        <span>{p.likeCount} support</span>
        <span>{p.verifyCount} verified</span>
      </div>
    </Link>
  );
}

async function CategoryMissionsSection({
  categoryId,
  slug,
  locale,
  count,
}: {
  categoryId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const missions = await fetchCategoryHubMissions(categoryId);
  const cfg = HUBS.category.sections.find((s) => s.key === 'missions')!;
  return (
    <HubSection
      title="Missions"
      count={count}
      viewAllHref={`/${locale}${cfg.viewAllHref(slug)}`}
      emptyMessage={cfg.emptyCoaching}
      emptyCtaLabel="Propose a mission"
      emptyCtaHref={`/${locale}/missions/new?category=${slug}`}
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

async function CategoryCirclesSection({
  categoryId,
  slug,
  locale,
  count,
}: {
  categoryId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const circles = await fetchCategoryHubCircles(categoryId);
  const cfg = HUBS.category.sections.find((s) => s.key === 'circles')!;
  return (
    <HubSection
      title="Action Circles"
      count={count}
      viewAllHref={`/${locale}${cfg.viewAllHref(slug)}`}
      emptyMessage={cfg.emptyCoaching}
      emptyCtaLabel="Start an action circle"
      emptyCtaHref={`/${locale}/action-circles/new?category=${slug}`}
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

async function CategoryEventsSection({
  categoryId,
  slug,
  locale,
  count,
}: {
  categoryId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const events = await fetchCategoryHubEvents(categoryId);
  const cfg = HUBS.category.sections.find((s) => s.key === 'events')!;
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

async function CategoryOrgsSection({
  categoryId,
  slug,
  locale,
  count,
}: {
  categoryId: string;
  slug: string;
  locale: string;
  count: number;
}) {
  const orgs = await fetchCategoryHubOrgs(categoryId);
  const cfg = HUBS.category.sections.find((s) => s.key === 'orgs')!;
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
// Top tags strip (rendered inline — lightweight, no Suspense needed)
// ---------------------------------------------------------------------------

function TopTagsSection({ tags, locale }: { tags: HubTopTag[]; locale: string }) {
  if (tags.length === 0) return null;
  return (
    <section aria-label="Related tags" className="border-t border-[rgb(var(--border))]">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-[rgb(var(--muted-foreground))]">
          Top tags in this category
        </h2>
        <ul className="flex flex-wrap gap-2" role="list">
          {tags.map((t) => (
            <li key={t.id}>
              <Link
                href={`/tags/${t.canonicalTag}`}
                locale={locale}
                className="inline-flex items-center gap-1.5 rounded-full border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-1.5 text-sm text-[rgb(var(--foreground))] hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                <Hash className="h-3 w-3 text-[rgb(var(--muted-foreground))]" aria-hidden="true" />
                {t.canonicalTag}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Sub-category chips
// ---------------------------------------------------------------------------

function SubCategoryChips({
  subCategories,
  parentLabel,
  locale,
}: {
  subCategories: SubCategory[];
  parentLabel: string;
  locale: string;
}) {
  if (subCategories.length === 0) return null;
  return (
    <div className="border-b border-[rgb(var(--border))] bg-[rgb(var(--muted))]/40">
      <div className="mx-auto max-w-5xl px-4 py-4 sm:px-6 lg:px-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[rgb(var(--muted-foreground))]">
          Sub-categories of {parentLabel}
        </p>
        <div
          className="flex flex-wrap gap-2"
          role="list"
          aria-label={`Sub-categories within ${parentLabel}`}
        >
          {subCategories.map((sub) => (
            <Link
              key={sub.id}
              href={`/categories/${sub.slug}`}
              locale={locale}
              role="listitem"
              className="inline-flex items-center gap-1 rounded-full border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-1.5 text-sm text-[rgb(var(--foreground))] hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              <Tag className="h-3 w-3 text-[rgb(var(--muted-foreground))]" aria-hidden="true" />
              {sub.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function CategoryHubPage({
  params,
  searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ locale, slug }, sp] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  const q = (sp.q ?? '').trim();
  const activeSort: HubSort =
    sp.sort === 'active' ? 'active' : sp.sort === 'top' ? 'top' : 'recent';

  const content = getCategoryContent(slug);

  // Resolve the category UUID (required for DB queries).
  // notFound() only if the slug isn't in the categories table at all.
  const categoryId = await fetchCategoryEntityId(slug);
  if (!categoryId) notFound();

  const label =
    content?.label_en ?? slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ');

  const [hubStats, followerCount, isFollowing, subCategories, topTags] = await Promise.all([
    fetchHubCategoryStats(categoryId),
    fetchEntityFollowerCount('category', categoryId),
    checkUserFollowsEntity('category', categoryId),
    fetchSubCategories(categoryId),
    fetchCategoryHubTopTags(slug),
  ]);

  const shareUrl = `${baseUrl}/${locale}/categories/${slug}`;
  const shareTitle = `${label} on SevaPremi`;

  const definedTermJsonLd = buildCategoryDefinedTermJsonLd({
    slug,
    label,
    description: content?.description_en ?? null,
    locale,
  });
  const breadcrumbJsonLd = buildCategoryBreadcrumbJsonLd({ slug, label, locale });

  const addCtas = HUBS.category.addCtas.map((cta) => ({
    label: cta.label,
    href: `/${locale}${cta.href(slug)}`,
    primary: cta.primary,
  }));

  void track({
    event: 'hub_viewed',
    entity_type: 'category',
    entity_id: slug,
    stage: 'view',
    locale,
    viewer_personas: [],
  });

  const stats = hubStats as HubCategoryStats;

  // ── Search mode ─────────────────────────────────────────────────────────
  const isSearching = q.length >= 2;
  const searchResults = isSearching
    ? await hubSearch('category', categoryId, q, { sort: activeSort })
    : null;

  if (isSearching && searchResults) {
    void track({
      event: 'hub_search',
      entity_type: 'category',
      entity_id: slug,
      stage: searchResults.total > 0 ? 'hit' : 'zero',
      locale,
      viewer_personas: [],
      kind: 'category',
      has_results: searchResults.total > 0,
    });
  }

  const hubBasePath = `/${locale}/categories/${slug}`;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(definedTermJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbJsonLd) }}
      />

      <HubShell
        entityType="category"
        entityId={categoryId}
        entitySlug={slug}
        label={label}
        oneLiner={content?.one_liner_en ?? null}
        followerCount={followerCount}
        initialFollowing={isFollowing}
        shareUrl={shareUrl}
        shareTitle={shareTitle}
        locale={locale}
        breadcrumbs={[
          { label: 'Categories', href: '/problem-categories' },
          { label, href: null },
        ]}
        description={content?.description_en}
        challenges={content?.challenges_en}
        aboutHeading="About"
        challengesHeading="Key challenges"
        autoPopulatedNote="Editorial copy — civic research by the SevaPremi team."
        addCtas={addCtas}
        initialQ={q}
      >
        {/* Sub-category chips */}
        <SubCategoryChips subCategories={subCategories} parentLabel={label} locale={locale} />

        {/* ── Search mode: sort strip + results or zero-result state ── */}
        {isSearching && searchResults ? (
          <>
            <div className="border-b border-[rgb(var(--border))]">
              <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
                <HubSortChips
                  basePath={hubBasePath}
                  activeSort={activeSort}
                  preserveParams={{ q }}
                />
              </div>
            </div>

            {searchResults.total === 0 ? (
              <CategoryZeroResult
                q={q}
                slug={slug}
                label={label}
                locale={locale}
                hubBasePath={hubBasePath}
              />
            ) : (
              <>
                {searchResults.problems.count > 0 && (
                  <HubSection
                    title="Problems & Posts"
                    count={searchResults.problems.count}
                    viewAllHref={`/${locale}${HUBS.category.sections.find((s) => s.key === 'problems')!.viewAllHref(slug)}`}
                    emptyMessage=""
                  >
                    {searchResults.problems.rows.map((p) => (
                      <ProblemCard key={p.id} problem={p} locale={locale} />
                    ))}
                  </HubSection>
                )}
                {searchResults.missions.count > 0 && (
                  <HubSection
                    title="Missions"
                    count={searchResults.missions.count}
                    viewAllHref={`/${locale}${HUBS.category.sections.find((s) => s.key === 'missions')!.viewAllHref(slug)}`}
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
                {searchResults.circles.count > 0 && (
                  <HubSection
                    title="Action Circles"
                    count={searchResults.circles.count}
                    viewAllHref={`/${locale}${HUBS.category.sections.find((s) => s.key === 'circles')!.viewAllHref(slug)}`}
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
                {searchResults.events.count > 0 && (
                  <HubSection
                    title="Events"
                    count={searchResults.events.count}
                    viewAllHref={`/${locale}${HUBS.category.sections.find((s) => s.key === 'events')!.viewAllHref(slug)}`}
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
                    viewAllHref={`/${locale}${HUBS.category.sections.find((s) => s.key === 'orgs')!.viewAllHref(slug)}`}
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
            {/* ── Normal mode: streaming sections ── */}

            {/* Problems & Posts */}
            <Suspense fallback={<HubSectionSkeleton title="Problems & Posts" />}>
              <CategoryProblemsSection
                categoryId={categoryId}
                slug={slug}
                locale={locale}
                count={stats.problemCount}
              />
            </Suspense>

            {/* Missions */}
            {stats.missionCount > 0 ? (
              <Suspense fallback={<HubSectionSkeleton title="Missions" />}>
                <CategoryMissionsSection
                  categoryId={categoryId}
                  slug={slug}
                  locale={locale}
                  count={stats.missionCount}
                />
              </Suspense>
            ) : (
              <HubSection
                title="Missions"
                count={0}
                viewAllHref={`/${locale}${HUBS.category.sections.find((s) => s.key === 'missions')!.viewAllHref(slug)}`}
                emptyMessage="No missions in this category yet. Propose one and rally your circle."
                emptyCtaLabel="Propose a mission"
                emptyCtaHref={`/${locale}/missions/new?category=${slug}`}
              />
            )}

            {/* Action Circles */}
            {stats.circleCount > 0 ? (
              <Suspense fallback={<HubSectionSkeleton title="Action Circles" />}>
                <CategoryCirclesSection
                  categoryId={categoryId}
                  slug={slug}
                  locale={locale}
                  count={stats.circleCount}
                />
              </Suspense>
            ) : (
              <HubSection
                title="Action Circles"
                count={0}
                viewAllHref={`/${locale}${HUBS.category.sections.find((s) => s.key === 'circles')!.viewAllHref(slug)}`}
                emptyMessage="No action circles in this category yet. Be the first SevaLeader to start one."
                emptyCtaLabel="Start an action circle"
                emptyCtaHref={`/${locale}/action-circles/new?category=${slug}`}
              />
            )}

            {/* Events */}
            {stats.eventCount > 0 && (
              <Suspense fallback={<HubSectionSkeleton title="Events" />}>
                <CategoryEventsSection
                  categoryId={categoryId}
                  slug={slug}
                  locale={locale}
                  count={stats.eventCount}
                />
              </Suspense>
            )}

            {/* Organizations */}
            {stats.orgCount > 0 && (
              <Suspense fallback={<HubSectionSkeleton title="Organizations" />}>
                <CategoryOrgsSection
                  categoryId={categoryId}
                  slug={slug}
                  locale={locale}
                  count={stats.orgCount}
                />
              </Suspense>
            )}

            {/* Top tags */}
            <TopTagsSection tags={topTags} locale={locale} />

            {/* Call-to-action footer */}
            <section className="border-t border-[rgb(var(--border))] bg-[rgb(var(--muted))]/30">
              <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6 lg:px-8">
                <h2 className="mb-2 text-xl font-bold tracking-tight text-[rgb(var(--foreground))]">
                  See a problem in {label}?
                </h2>
                <p className="mx-auto mb-6 max-w-prose text-sm text-[rgb(var(--muted-foreground))]">
                  Document it, tag the right people, and connect with others already working on it.
                  Every verified report moves the needle.
                </p>
                <Link
                  href={{ pathname: '/problems/new', query: { category: slug } }}
                  locale={locale}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                >
                  Report a problem in {label}
                </Link>
              </div>
            </section>
          </>
        )}
      </HubShell>
    </>
  );
}

// ---------------------------------------------------------------------------
// Zero-result state — coaching copy + Add taxonomy CTAs
// ---------------------------------------------------------------------------

function CategoryZeroResult({
  q,
  slug,
  label,
  locale,
  hubBasePath,
}: {
  q: string;
  slug: string;
  label: string;
  locale: string;
  hubBasePath: string;
}) {
  return (
    <section className="border-t border-[rgb(var(--border))]">
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <p className="mb-2 text-lg font-semibold text-[rgb(var(--foreground))]">
          No results for &ldquo;{q}&rdquo; in {label}
        </p>
        <p className="mb-8 text-sm text-[rgb(var(--muted-foreground))]">
          Be the first to add content here — report a problem, start an action circle, or add a
          related tag.
        </p>
        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
          <Link
            href={{ pathname: '/problems/new', query: { category: slug, title: q } }}
            locale={locale}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            Report &ldquo;{q}&rdquo; as a problem
          </Link>
          <AddTagDialog
            prefillLabel={q}
            triggerLabel={`Add tag "${q}"`}
            triggerClassName="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-5 py-2.5 text-sm font-medium hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          />
        </div>
        <div className="mt-8 border-t border-[rgb(var(--border))] pt-6">
          <p className="text-sm text-[rgb(var(--muted-foreground))]">
            Follow this category to get notified when content is added.
          </p>
          <Link
            href={hubBasePath as never}
            className="mt-2 inline-block text-sm font-medium text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            ← Back to {label}
          </Link>
        </div>
      </div>
    </section>
  );
}
