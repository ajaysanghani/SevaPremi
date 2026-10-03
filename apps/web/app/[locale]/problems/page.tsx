import type { Metadata } from 'next';
import { Suspense } from 'react';
import Image from 'next/image';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import {
  Heart,
  MessageSquare,
  Share2,
  Eye,
  MapPin,
  Sparkles,
  Lightbulb,
  Users,
} from 'lucide-react';
import { Link } from '@/i18n/routing';
import { getPublicProblems } from '@/lib/problems/get-public-problems';
import { solutionsForProblemHref, actionCirclesForProblemHref } from '@/lib/problems/funnel';
import {
  PERSONA_KEYS,
  PROBLEM_CATEGORIES,
  PROBLEM_STATUSES,
  TAG_VOCABULARY,
  type ProblemCategory,
} from '@sevapremi/validators';
import { HelpAnchor } from '@sevapremi/ui';
import { track } from '@sevapremi/analytics';
import {
  adjacentLayers,
  dayOfYear,
  getCatalogueEntries,
  getLayerForLocality,
  seededShuffle,
} from '@/lib/problems/common-catalogue';
import { ViewToggle } from './ViewToggle';
import { ActiveFiltersBar } from './ActiveFiltersBar';
import { ProblemCardLink } from './ProblemCardLink';
import { LocalityCookieRefresh } from './LocalityCookieRefresh';
import { PageLocationBar } from '@/components/page-location-bar';
import { FilterRail, type FilterGroup } from '@/components/filter-rail';
import {
  applyFilters,
  computeStatusCounts,
  parseStatusList,
  parseTagList,
  resolveLocality,
  sortProblems,
  type ProblemRow,
} from './filter';

// The problems directory is the universal entry point — every persona
// uses it (citizens browse, experts verify, donors filter, etc.).
export const personas = PERSONA_KEYS;

// Bare /problems prerenders (ISR); filtered views via searchParams render
// dynamically. No request-time APIs (cookies/headers) on the server path.
export const revalidate = 300;

// ── Visual mappings (colour only — labels come from i18n) ─────────────────────

const CATEGORY_COLORS: Record<string, string> = {
  waste: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  water: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  sanitation: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300',
  health: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  education: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  public_safety: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
  transport: 'bg-slate-100 text-slate-800 dark:bg-slate-900/40 dark:text-slate-300',
  energy: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300',
  housing: 'bg-lime-100 text-lime-800 dark:bg-lime-900/40 dark:text-lime-300',
  livelihood: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  environment: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  women_safety: 'bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-300',
  child_welfare: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
  governance: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300',
  other: 'bg-gray-100 text-gray-800 dark:bg-gray-900/40 dark:text-gray-300',
};

const STATUS_COLORS: Record<string, string> = {
  reported: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  acknowledged: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  in_progress: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  resolved: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  archived: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

const SEVERITY_COLORS = [
  '',
  'bg-gray-400',
  'bg-blue-400',
  'bg-amber-400',
  'bg-orange-500',
  'bg-red-600',
];
const SEVERITY_KEYS = ['', 'minor', 'low', 'moderate', 'high', 'critical'] as const;

const CATEGORY_FALLBACK_EMOJI: Record<string, string> = {
  water: '💧',
  waste: '🗑',
  health: '🏥',
};

const SORT_OPTIONS = ['newest', 'severity'] as const;

// ── Types ─────────────────────────────────────────────────────────────────────

type Problem = ProblemRow & {
  created_at: string;
  is_editorial: boolean;
  cover_image_url: string | null;
  cover_image_alt: string;
  like_count: number;
  comment_count: number;
  share_count: number;
  view_count: number;
  template_count: number;
  circle_count: number;
  source: 'db' | 'catalogue';
  template_id?: string;
  catalogue_layer?: string;
};

type FilterState = {
  category?: string;
  status?: string;
  sort?: string;
  q?: string;
  view?: string;
  localityId?: string;
  locality?: string;
  needs_verification?: string;
  tag?: string;
};

// ── SEO ───────────────────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'problems.meta' });
  const canonical = `/${locale}/problems`;
  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical,
      languages: { 'en-IN': `/en/problems` },
    },
    openGraph: {
      title: t('ogTitle'),
      description: t('ogDescription'),
      url: canonical,
      type: 'website',
    },
  };
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function ProblemsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<FilterState>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations('problems');
  const tCategory = await getTranslations('problems.category');
  const tStatus = await getTranslations('problems.status');
  const tSeverity = await getTranslations('problems.severity');
  const tSort = await getTranslations('problems.sort');
  const tTag = await getTranslations('problems.tag');
  const tCatalogueLayer = await getTranslations('problems.catalogue.layer');
  const tCatalogue = await getTranslations('problems.catalogue');
  const tFunnel = await getTranslations('problems.funnel');

  const filters = await searchParams;
  const activeCategory = filters.category ?? '';
  const activeStatus = filters.status ?? '';
  const activeSort = filters.sort ?? 'newest';
  const activeQ = filters.q ?? '';
  const needsVerification = filters.needs_verification === '1';
  const activeStatuses = parseStatusList(filters.status);
  const activeTags = parseTagList(filters.tag);

  // ── Locality resolution: URL param only ───────────────────────────────────
  // The server path is cookie-free so bare /problems can prerender. The
  // sp_loc cookie is applied client-side by <LocalityCookieRefresh>, which
  // navigates to ?locality=<label> when a locality is set.
  const { value: effectiveLocality, source: localitySource } = resolveLocality(
    filters.locality, // undefined ≠ '' — URL absent vs explicitly cleared
    null,
  );

  // view: URL param only → default 'card'
  const activeView: 'card' | 'list' =
    filters.view === 'card' || filters.view === 'list' ? filters.view : 'card';

  // ── Fetch: one cached query for all public problems; filter in memory ──
  const rawRows = await getPublicProblems();

  // ── Process rows ───────────────────────────────────────────────────────────
  const allProblems: Problem[] = rawRows.map((row: any) => {
    const allI18n: any[] = Array.isArray(row.post_i18n)
      ? row.post_i18n
      : row.post_i18n
        ? [row.post_i18n]
        : [];
    const i18n = allI18n.find((x) => x.locale === locale) ??
      allI18n.find((x) => x.locale === 'en') ??
      allI18n[0] ?? { title: '', body: '' };

    const pd = Array.isArray(row.problem_details) ? row.problem_details[0] : row.problem_details;
    const media: any[] = ((row.post_media as any[]) ?? []).sort((a, b) => a.position - b.position);

    return {
      id: row.id,
      slug: row.slug,
      created_at: row.created_at as string,
      tags: (row.tags as string[]) ?? [],
      is_editorial: Boolean(row.is_editorial),
      title: i18n.title ?? '',
      body: i18n.body ?? '',
      category: pd?.category ?? '',
      severity: pd?.severity ?? 1,
      status: pd?.status ?? 'reported',
      cover_image_url: media[0]?.public_url ?? null,
      cover_image_alt: media[0]?.alt_text ?? '',
      like_count: row.like_count ?? 0,
      verify_count: row.verify_count ?? 0,
      comment_count: row.comment_count ?? 0,
      share_count: row.share_count ?? 0,
      view_count: row.view_count ?? 0,
      template_count: row.template_count ?? 0,
      circle_count: row.circle_count ?? 0,
      source: 'db' as const,
    };
  });

  // All filtering is in memory now — category/status/tag/needs/q/locality.
  const dbProblems = sortProblems(
    applyFilters(allProblems, filters, effectiveLocality),
    activeSort,
  ).slice(0, 60);

  // ── Common-problem catalogue (JSON, runtime-loaded) ───────────────────────
  // Mix curated common-problem cards with real DB rows so every locality has
  // substance even before residents file real reports. Catalogue entries are
  // pulled from adjacent layers (current ± 1 step) so a "locality" view shows
  // nearby + locality + area_cluster commons. The localities.layer column is
  // a P2.2 pending decision — use the stopgap UUID map until then.
  const currentLayer = getLayerForLocality(filters.localityId);
  const categoryFilter: ProblemCategory | '' =
    activeCategory && PROBLEM_CATEGORIES.includes(activeCategory as ProblemCategory)
      ? (activeCategory as ProblemCategory)
      : '';
  const catalogueRaw =
    activeQ || activeStatuses.length > 0 || activeTags.length > 0 || needsVerification
      ? [] // hide catalogue when filters that don't apply to it are active
      : getCatalogueEntries({
          layers: adjacentLayers(currentLayer),
          category: categoryFilter || undefined,
          locale,
        });

  const catalogueProblems: Problem[] = catalogueRaw.map((c) => ({
    id: `cat-${c.id}`,
    slug: '',
    tags: c.default_tags,
    title: c.title,
    body: c.summary,
    category: c.category,
    severity: c.severity_hint,
    status: 'reported',
    verify_count: 0,
    created_at: new Date().toISOString(),
    is_editorial: false,
    cover_image_url: null,
    cover_image_alt: '',
    like_count: 0,
    comment_count: 0,
    share_count: 0,
    view_count: 0,
    template_count: 0,
    circle_count: 0,
    source: 'catalogue' as const,
    template_id: c.id,
    catalogue_layer: c.layer,
  }));

  // Deterministic mix: stable on refresh during the day, varies day-to-day.
  const shuffleSeed = `${(filters.localityId ?? effectiveLocality) || 'global'}-${dayOfYear()}`;
  const problems =
    activeSort === 'severity'
      ? sortProblems([...dbProblems, ...catalogueProblems], 'severity')
      : seededShuffle([...dbProblems, ...catalogueProblems], shuffleSeed);

  // ── Status counts: derived from the full cached set ──
  const statusCounts = computeStatusCounts(allProblems);
  const totalProblems = allProblems.length;

  // ── Analytics ─────────────────────────────────────────────────────────────
  const hasActiveFilter =
    activeCategory ||
    activeStatus ||
    activeQ ||
    effectiveLocality ||
    activeTags.length > 0 ||
    needsVerification;

  if (hasActiveFilter) {
    void track({
      event: 'problems_filter_applied',
      locale,
      entity_type: 'problem_directory',
      entity_id: 'directory',
      stage: 'problem',
      viewer_personas: [],
      category: activeCategory || undefined,
      status: activeStatus || undefined,
      q: activeQ || undefined,
      locality: effectiveLocality || undefined,
      locality_source: localitySource,
      tag: filters.tag || undefined,
      needs_verification: needsVerification ? '1' : undefined,
      sort: activeSort,
    });
  }

  // ── JSON-LD ────────────────────────────────────────────────────────────────
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: t('meta.ogTitle'),
    url: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com'}/${locale}/problems`,
    numberOfItems: problems.length,
    itemListElement: problems.slice(0, 10).map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: p.title,
      url: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com'}/${locale}/problems/${p.slug}`,
    })),
  };

  const cardHref = buildHref(filters, { view: 'card' });
  const listHref = buildHref(filters, { view: 'list' });

  const categoryLabel = (value: string) =>
    PROBLEM_CATEGORIES.includes(value as (typeof PROBLEM_CATEGORIES)[number])
      ? tCategory(value as never)
      : value;
  const statusLabel = (value: string) =>
    PROBLEM_STATUSES.includes(value as (typeof PROBLEM_STATUSES)[number])
      ? tStatus(value as never)
      : value;
  const tagLabel = (value: string) =>
    TAG_VOCABULARY.includes(value as (typeof TAG_VOCABULARY)[number])
      ? tTag(value as never)
      : value;

  const catalogueLabels = {
    badge: tCatalogue('badge'),
    tapToReport: tCatalogue('tapToReport'),
    commonIn: (layer: string) => tCatalogue('commonIn', { layer: tCatalogueLayer(layer as never) }),
  };

  const funnelLabels: FunnelLabels = {
    solutions: (count: number) => tFunnel('solutions', { count }),
    circles: (count: number) => tFunnel('circles', { count }),
    solutionsAria: tFunnel('solutionsAria'),
    circlesAria: tFunnel('circlesAria'),
  };

  // ── FilterRail config (single source of truth for left rail + mobile drawer) ──
  const filterGroups: FilterGroup[] = [
    {
      id: 'category',
      label: t('sidebar.category'),
      mode: 'single',
      queryKey: 'category',
      options: PROBLEM_CATEGORIES.map((c) => ({ slug: c, label: categoryLabel(c) })),
      active: activeCategory || undefined,
      allLabel: t('sidebar.all'),
      totalCount: totalProblems,
    },
    {
      id: 'status',
      label: t('sidebar.status'),
      mode: 'multi',
      queryKey: 'status',
      options: PROBLEM_STATUSES.map((s) => ({
        slug: s,
        label: statusLabel(s),
        count: statusCounts[s] ?? 0,
      })),
      active: activeStatuses,
    },
    {
      id: 'tag',
      label: t('tagsSidebar'),
      mode: 'multi',
      queryKey: 'tag',
      options: TAG_VOCABULARY.map((slug) => ({ slug, label: `#${tagLabel(slug)}` })),
      active: activeTags,
    },
    {
      id: 'sort',
      label: t('sort.label'),
      mode: 'single',
      queryKey: 'sort',
      options: SORT_OPTIONS.map((s) => ({ slug: s, label: tSort(s) })),
      active: activeSort,
      showAll: false,
    },
  ];

  const railPreserveParams = {
    q: activeQ || undefined,
    locality: filters.locality,
    localityId: filters.localityId,
    view: activeView,
    needs_verification: filters.needs_verification,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Suspense fallback={null}>
        <LocalityCookieRefresh />
      </Suspense>

      <div className="mx-auto max-w-7xl px-6 py-10">
        {/* ── Header ── */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              <HelpAnchor slug="problem">{t('title')}</HelpAnchor>
            </h1>
            <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
              {problems.length > 0
                ? t('summary', { count: problems.length })
                : t('summaryFallback')}
            </p>
          </div>
          <Link
            href="/problems/new"
            className="bg-brand-600 hover:bg-brand-700 inline-flex min-h-11 shrink-0 items-center rounded-full px-5 py-2.5 text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-600))]"
          >
            {t('reportCta')}
          </Link>
        </div>

        <PageLocationBar />

        <div className="mt-6 flex flex-col gap-6 lg:flex-row">
          <FilterRail
            basePath="/problems"
            preserveParams={railPreserveParams}
            groups={filterGroups}
            ariaLabel={t('sidebar.ariaLabel')}
            heading={t('sidebar.heading')}
            mobileSummary={t('sidebar.mobileSummary')}
          />

          {/* ── Main content ── */}
          <main className="min-w-0 flex-1">
            {/* Search + view toggle (sort lives in the filter rail) */}
            <div className="flex flex-wrap items-center gap-3">
              <form method="GET" className="flex-1">
                <input
                  type="search"
                  name="q"
                  defaultValue={activeQ}
                  placeholder={t('search')}
                  aria-label={t('search')}
                  className="focus:border-brand-500 w-full rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-4 py-2.5 text-sm outline-none focus:bg-[rgb(var(--background))]"
                />
              </form>
              <ViewToggle
                currentView={activeView}
                cardHref={cardHref}
                listHref={listHref}
                cardsLabel={t('view.cards')}
                listLabel={t('view.list')}
              />
            </div>

            {/* Active filters */}
            <ActiveFiltersBar
              filters={filters}
              effectiveLocality={effectiveLocality}
              localitySource={localitySource}
              categoryLabel={categoryLabel}
              statusLabel={statusLabel}
              tagLabel={tagLabel}
            />

            {/* Problems */}
            {problems.length > 0 ? (
              activeView === 'list' ? (
                <div className="mt-4 flex flex-col gap-2">
                  {problems.map((p) => (
                    <ProblemListRow
                      key={p.id}
                      problem={p}
                      locale={locale}
                      localityId={filters.localityId}
                      categoryText={categoryLabel(p.category)}
                      statusText={statusLabel(p.status)}
                      severityText={tSeverity(SEVERITY_KEYS[p.severity] as never)}
                      editorialLabel={t('editorial')}
                      catalogueLabels={catalogueLabels}
                      funnelLabels={funnelLabels}
                      engagementLabels={{
                        likes: t('engagement.likes'),
                        comments: t('engagement.comments'),
                        shares: t('engagement.shares'),
                        views: t('engagement.views'),
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {problems.map((p) => (
                    <ProblemCard
                      key={p.id}
                      problem={p}
                      locale={locale}
                      localityId={filters.localityId}
                      categoryText={categoryLabel(p.category)}
                      statusText={statusLabel(p.status)}
                      severityText={tSeverity(SEVERITY_KEYS[p.severity] as never)}
                      editorialLabel={t('editorial')}
                      catalogueLabels={catalogueLabels}
                      funnelLabels={funnelLabels}
                      engagementLabels={{
                        likes: t('engagement.likes'),
                        comments: t('engagement.comments'),
                        shares: t('engagement.shares'),
                        views: t('engagement.views'),
                      }}
                    />
                  ))}
                </div>
              )
            ) : (
              <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[rgb(var(--border))] py-24 text-center">
                <p className="text-lg font-medium">
                  {hasActiveFilter ? t('empty.filteredTitle') : t('empty.noneTitle')}
                </p>
                <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
                  {hasActiveFilter ? t('empty.filteredBody') : t('empty.noneBody')}
                </p>
                {!hasActiveFilter && (
                  <Link
                    href="/problems/new"
                    className="bg-brand-600 hover:bg-brand-700 mt-6 inline-flex min-h-11 items-center rounded-full px-6 py-2.5 text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-600))]"
                  >
                    {t('reportCta')}
                  </Link>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    </>
  );
}

// ── ProblemCard ───────────────────────────────────────────────────────────────

type CatalogueLabels = {
  badge: string;
  tapToReport: string;
  commonIn: (layer: string) => string;
};

type FunnelLabels = {
  solutions: (count: number) => string;
  circles: (count: number) => string;
  solutionsAria: string;
  circlesAria: string;
};

type CardProps = {
  problem: Problem;
  locale: string;
  localityId?: string;
  categoryText: string;
  statusText: string;
  severityText: string;
  editorialLabel: string;
  engagementLabels: { likes: string; comments: string; shares: string; views: string };
  catalogueLabels: CatalogueLabels;
  funnelLabels: FunnelLabels;
};

function buildCatalogueHref(templateId: string): string {
  return `/problems/catalogue/${templateId}`;
}

// Funnel buttons: the two next steps off a problem. Solution Blueprints are
// universal; Action Circles are local. Counts render even at 0, where the label
// flips to an invitation to contribute (hard rule 11 — no bare empty state).
function FunnelButtons({
  slug,
  templateCount,
  circleCount,
  labels,
}: {
  slug: string;
  templateCount: number;
  circleCount: number;
  labels: FunnelLabels;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Link
        href={solutionsForProblemHref(slug)}
        aria-label={labels.solutionsAria}
        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-3 py-2 text-xs font-medium text-[rgb(var(--foreground))] transition-colors hover:border-[rgb(var(--brand-600))] hover:text-[rgb(var(--brand-700))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-600))]"
      >
        <Lightbulb size={14} aria-hidden="true" />
        <span className="truncate">{labels.solutions(templateCount)}</span>
      </Link>
      <Link
        href={actionCirclesForProblemHref(slug)}
        aria-label={labels.circlesAria}
        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-3 py-2 text-xs font-medium text-[rgb(var(--foreground))] transition-colors hover:border-[rgb(var(--brand-600))] hover:text-[rgb(var(--brand-700))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-600))]"
      >
        <Users size={14} aria-hidden="true" />
        <span className="truncate">{labels.circles(circleCount)}</span>
      </Link>
    </div>
  );
}

function ProblemCard({
  problem: p,
  locale,
  localityId,
  categoryText,
  statusText,
  severityText,
  editorialLabel,
  engagementLabels,
  catalogueLabels,
  funnelLabels,
}: CardProps) {
  const categoryColor = CATEGORY_COLORS[p.category] ?? CATEGORY_COLORS.other;
  const statusColor = STATUS_COLORS[p.status] ?? STATUS_COLORS.reported;
  const severityColor = SEVERITY_COLORS[p.severity] ?? 'bg-gray-400';
  const isCatalogue = p.source === 'catalogue';

  const excerpt = p.body
    .replace(/\*\*.*?\*\*/g, '')
    .replace(/\n+/g, ' ')
    .trim()
    .slice(0, 160);

  const dateStr = new Date(p.created_at).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const fallbackEmoji = CATEGORY_FALLBACK_EMOJI[p.category];

  const href = isCatalogue ? buildCatalogueHref(p.template_id ?? '') : `/problems/${p.slug}`;

  return (
    <div className="flex flex-col gap-2">
      <ProblemCardLink
        href={href}
        slug={p.slug || (p.template_id ?? p.id)}
        locale={locale}
        source={p.source}
        className={[
          'group flex flex-col overflow-hidden rounded-2xl border bg-[rgb(var(--background))] transition-shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-600))]',
          isCatalogue ? 'border-dashed border-[rgb(var(--border))]' : 'border-[rgb(var(--border))]',
        ].join(' ')}
      >
        {p.cover_image_url ? (
          <div className="relative aspect-video w-full overflow-hidden bg-[rgb(var(--muted))]">
            <Image
              src={p.cover_image_url}
              alt={p.cover_image_alt || p.title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
            />
          </div>
        ) : (
          <div className="flex aspect-video w-full items-center justify-center bg-[rgb(var(--muted))]">
            {fallbackEmoji ? (
              <span className="text-3xl opacity-30" aria-hidden="true">
                {fallbackEmoji}
              </span>
            ) : (
              <MapPin
                size={32}
                className="text-[rgb(var(--muted-foreground))] opacity-30"
                aria-hidden="true"
              />
            )}
          </div>
        )}

        <div className="flex flex-1 flex-col p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${categoryColor}`}
            >
              {categoryText}
            </span>
            {isCatalogue ? (
              <span className="border-brand-200 text-brand-700 dark:border-brand-700 dark:text-brand-300 inline-flex items-center gap-1 rounded-full border bg-transparent px-2 py-0.5 text-xs font-medium">
                <Sparkles size={10} aria-hidden="true" />
                {catalogueLabels.commonIn(p.catalogue_layer ?? 'locality')}
              </span>
            ) : (
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusColor}`}
              >
                {statusText}
              </span>
            )}
            <span className="ml-auto flex items-center gap-1 text-xs text-[rgb(var(--muted-foreground))]">
              <span className={`h-2 w-2 rounded-full ${severityColor}`} aria-hidden="true" />
              {severityText}
            </span>
          </div>

          <h2 className="group-hover:text-brand-700 dark:group-hover:text-brand-300 mt-2.5 line-clamp-2 text-sm font-semibold leading-snug">
            {p.title}
          </h2>

          {excerpt && (
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[rgb(var(--muted-foreground))]">
              {excerpt}
            </p>
          )}

          {p.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {p.tags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[rgb(var(--muted))] px-2 py-0.5 text-xs text-[rgb(var(--muted-foreground))]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="mt-auto pt-3">
            {isCatalogue ? (
              <span className="text-brand-700 dark:text-brand-300 inline-flex items-center gap-1 text-xs font-medium">
                {catalogueLabels.tapToReport}
              </span>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[rgb(var(--muted-foreground))]">{dateStr}</span>
                  {p.is_editorial && (
                    <span className="bg-brand-50 text-brand-700 dark:bg-brand-950/30 dark:text-brand-300 rounded-full px-2 py-0.5 text-xs font-medium">
                      {editorialLabel}
                    </span>
                  )}
                </div>
                <EngagementBar problem={p} className="mt-2" labels={engagementLabels} />
              </>
            )}
          </div>
        </div>
      </ProblemCardLink>
      {!isCatalogue && (
        <FunnelButtons
          slug={p.slug}
          templateCount={p.template_count}
          circleCount={p.circle_count}
          labels={funnelLabels}
        />
      )}
    </div>
  );
}

// ── ProblemListRow ────────────────────────────────────────────────────────────

function ProblemListRow({
  problem: p,
  locale,
  localityId,
  categoryText,
  statusText,
  severityText,
  editorialLabel,
  engagementLabels,
  catalogueLabels,
  funnelLabels,
}: CardProps) {
  const categoryColor = CATEGORY_COLORS[p.category] ?? CATEGORY_COLORS.other;
  const statusColor = STATUS_COLORS[p.status] ?? STATUS_COLORS.reported;
  const severityColor = SEVERITY_COLORS[p.severity] ?? 'bg-gray-400';
  const isCatalogue = p.source === 'catalogue';

  const dateStr = new Date(p.created_at).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const fallbackEmoji = CATEGORY_FALLBACK_EMOJI[p.category];

  const href = isCatalogue ? buildCatalogueHref(p.template_id ?? '') : `/problems/${p.slug}`;

  return (
    <div className="flex flex-col gap-2">
      <ProblemCardLink
        href={href}
        slug={p.slug || (p.template_id ?? p.id)}
        locale={locale}
        source={p.source}
        className={[
          'group flex items-start gap-3 rounded-xl border bg-[rgb(var(--background))] p-3 transition-shadow hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-600))]',
          isCatalogue ? 'border-dashed border-[rgb(var(--border))]' : 'border-[rgb(var(--border))]',
        ].join(' ')}
      >
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-[rgb(var(--muted))]">
          {p.cover_image_url ? (
            <Image
              src={p.cover_image_url}
              alt={p.cover_image_alt || p.title}
              fill
              className="object-cover"
              sizes="64px"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-xl opacity-30">
              {fallbackEmoji ?? (
                <MapPin
                  size={20}
                  className="text-[rgb(var(--muted-foreground))]"
                  aria-hidden="true"
                />
              )}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${categoryColor}`}
            >
              {categoryText}
            </span>
            {isCatalogue ? (
              <span className="border-brand-200 text-brand-700 dark:border-brand-700 dark:text-brand-300 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium">
                <Sparkles size={10} aria-hidden="true" />
                {catalogueLabels.commonIn(p.catalogue_layer ?? 'locality')}
              </span>
            ) : (
              <span
                className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${statusColor}`}
              >
                {statusText}
              </span>
            )}
            <span className="flex items-center gap-1 text-xs text-[rgb(var(--muted-foreground))]">
              <span className={`h-2 w-2 rounded-full ${severityColor}`} aria-hidden="true" />
              {severityText}
            </span>
          </div>

          <h2 className="group-hover:text-brand-700 dark:group-hover:text-brand-300 mt-1 line-clamp-1 text-sm font-semibold">
            {p.title}
          </h2>

          {isCatalogue ? (
            <div className="text-brand-700 dark:text-brand-300 mt-1 text-xs font-medium">
              {catalogueLabels.tapToReport}
            </div>
          ) : (
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[rgb(var(--muted-foreground))]">
              <span>{dateStr}</span>
              {p.is_editorial && (
                <span className="bg-brand-50 text-brand-700 dark:bg-brand-950/30 dark:text-brand-300 rounded-full px-2 py-0.5 text-xs font-medium">
                  {editorialLabel}
                </span>
              )}
              <EngagementBar problem={p} className="ml-auto" labels={engagementLabels} />
            </div>
          )}
        </div>
      </ProblemCardLink>
      {!isCatalogue && (
        <FunnelButtons
          slug={p.slug}
          templateCount={p.template_count}
          circleCount={p.circle_count}
          labels={funnelLabels}
        />
      )}
    </div>
  );
}

// ── EngagementBar — display-only (interactions land in P2.0) ────────────────

function EngagementBar({
  problem: p,
  className = '',
  labels,
}: {
  problem: Problem;
  className?: string;
  labels: { likes: string; comments: string; shares: string; views: string };
}) {
  return (
    <div
      className={`flex items-center gap-3 text-xs text-[rgb(var(--muted-foreground))] ${className}`}
    >
      <span className="flex items-center gap-1" title={labels.likes} aria-label={labels.likes}>
        <Heart size={12} aria-hidden="true" /> {p.like_count}
      </span>
      <span
        className="flex items-center gap-1"
        title={labels.comments}
        aria-label={labels.comments}
      >
        <MessageSquare size={12} aria-hidden="true" /> {p.comment_count}
      </span>
      <span className="flex items-center gap-1" title={labels.shares} aria-label={labels.shares}>
        <Share2 size={12} aria-hidden="true" /> {p.share_count}
      </span>
      <span className="flex items-center gap-1" title={labels.views} aria-label={labels.views}>
        <Eye size={12} aria-hidden="true" /> {p.view_count}
      </span>
    </div>
  );
}

// ── buildHref ─────────────────────────────────────────────────────────────────

function buildHref(current: FilterState, overrides: Partial<FilterState>): string {
  const merged = { ...current, ...overrides };
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    // Distinguish "explicit empty" (locality cleared by user) from "absent".
    // Empty string for locality is preserved in URL; undefined is dropped.
    if (v !== undefined && v !== null) {
      if (v === '') {
        // Only locality uses this sentinel — preserve it.
        if (k === 'locality') params.set(k, '');
      } else {
        params.set(k, v as string);
      }
    }
  }
  const qs = params.toString();
  return `/problems${qs ? `?${qs}` : ''}`;
}
