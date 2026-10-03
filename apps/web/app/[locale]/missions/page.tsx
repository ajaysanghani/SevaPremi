import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Flame, Target, Users, ArrowRight, BookOpen, HandCoins } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { getPublicMissions, type MissionFilters } from '@/lib/missions/get-public-missions';
import {
  MISSION_SCOPE_LAYER_LABELS as SCOPE_LABELS,
  missionScopeLayerLabel,
} from '@/lib/missions/scope-layer';

// Missions serve every persona: citizens follow missions, leaders propose them,
// experts verify the templates they run from, connectors amplify them.
export const personas = ['sevapremi', 'leader', 'expert', 'connector'] as const;

const STATUS_LABELS: Record<string, string> = {
  active: 'Active',
  stalled: 'Needs help',
  completed: 'Completed',
  archived: 'Archived',
};

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-700',
  stalled: 'bg-amber-50 text-amber-700',
  completed: 'bg-gray-100 text-gray-600',
  archived: 'bg-gray-100 text-gray-500',
};

const INITIATOR_LABELS: Record<string, string> = {
  govt_body: 'Government',
  ngo: 'NGO',
  individual: 'Individual',
  corporate: 'Corporate',
  school: 'Academia',
  other: 'Other',
};

const SECTOR_TAG_OPTIONS: [string, string][] = [
  ['sector:startup', 'Startup'],
  ['sector:faith', 'Spiritual / Faith'],
];

const SCOPE_OPTIONS = Object.entries(SCOPE_LABELS);
const STATUS_OPTIONS: [string, string][] = [
  ['active', 'Active'],
  ['stalled', 'Needs help'],
  ['completed', 'Completed'],
];
const INITIATOR_OPTIONS = Object.entries(INITIATOR_LABELS);

function filterHref(
  current: Record<string, string | undefined>,
  key: string,
  value: string,
): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(current)) {
    if (v) params.set(k, v);
  }
  if (params.get(key) === value) {
    params.delete(key);
  } else {
    params.set(key, value);
  }
  const qs = params.toString();
  return qs ? `/missions?${qs}` : '/missions';
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const canonical = `/${locale}/missions`;
  return {
    title: 'Missions — strategic programmes driving civic change | SevaPremi',
    description:
      'Browse active Missions across India — state-wide and national programmes anchoring Action Circles to verified Solution Blueprints. Propose a Mission or follow one near you.',
    alternates: {
      canonical,
      languages: { 'en-IN': '/en/missions' },
    },
    openGraph: {
      title: 'Missions on SevaPremi',
      description:
        'Strategic programmes that unite Action Circles, verified plans, and community leaders to drive real civic change.',
      url: canonical,
      type: 'website',
    },
  };
}

export default async function MissionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;

  const activeFilters: Record<string, string | undefined> = {
    scope_layer: typeof sp.scope_layer === 'string' ? sp.scope_layer : undefined,
    initiator_kind: typeof sp.initiator_kind === 'string' ? sp.initiator_kind : undefined,
    sector_tag: typeof sp.sector_tag === 'string' ? sp.sector_tag : undefined,
    status: typeof sp.status === 'string' ? sp.status : undefined,
    funding_open: sp.funding_open === '1' ? '1' : undefined,
  };

  const filters: MissionFilters = {
    scopeLayer: activeFilters.scope_layer,
    initiatorKind: activeFilters.initiator_kind,
    sectorTag: activeFilters.sector_tag,
    status: activeFilters.status,
    fundingOpen: activeFilters.funding_open === '1',
  };

  const missions = await getPublicMissions(filters);

  const hasActiveFilters = Object.values(activeFilters).some(Boolean);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Missions on SevaPremi',
    description:
      'Strategic civic programmes across India — state-wide and national missions anchoring Action Circles to verified plans.',
    url: `https://sevapremi.com/${locale}/missions`,
    inLanguage: 'en-IN',
    hasPart: missions.map((m) => ({
      '@type': 'Project',
      name: m.name,
      url: `https://sevapremi.com/${locale}/missions/${m.slug}`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {/* ── Hero ── */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[rgb(var(--brand-600))]">
              <Flame size={13} aria-hidden="true" />
              Missions
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Strategic programmes driving civic change
            </h1>
            <p className="mt-2 text-base text-[rgb(var(--muted-foreground))]">
              A Mission is the strategic parent of Action Circles — a state-wide or national
              programme anchored to verified Solution Blueprints, with SevaLeaders coordinating
              execution across localities.
            </p>
          </div>
        </header>

        {/* ── Faceted filter bar ── */}
        <div
          className="mt-6 space-y-3 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4"
          role="search"
          aria-label="Mission filters"
        >
          {/* Scope layer */}
          <fieldset>
            <legend className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
              Scope
            </legend>
            <div className="flex flex-wrap gap-2">
              {SCOPE_OPTIONS.map(([value, label]) => {
                const isActive = activeFilters.scope_layer === value;
                return (
                  <Link
                    key={value}
                    href={filterHref(activeFilters, 'scope_layer', value) as never}
                    aria-current={isActive ? ('true' as const) : undefined}
                    className={[
                      'inline-flex min-h-[36px] items-center rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]',
                      isActive
                        ? 'bg-[rgb(var(--brand-600))] text-white'
                        : 'bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--brand-50))] hover:text-[rgb(var(--brand-700))]',
                    ].join(' ')}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
          </fieldset>

          {/* Status */}
          <fieldset>
            <legend className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
              Status
            </legend>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map(([value, label]) => {
                const isActive = activeFilters.status === value;
                return (
                  <Link
                    key={value}
                    href={filterHref(activeFilters, 'status', value) as never}
                    aria-current={isActive ? ('true' as const) : undefined}
                    className={[
                      'inline-flex min-h-[36px] items-center rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]',
                      isActive
                        ? 'bg-[rgb(var(--brand-600))] text-white'
                        : 'bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--brand-50))] hover:text-[rgb(var(--brand-700))]',
                    ].join(' ')}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
          </fieldset>

          {/* Initiator kind */}
          <fieldset>
            <legend className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
              Who runs it
            </legend>
            <div className="flex flex-wrap gap-2">
              {INITIATOR_OPTIONS.map(([value, label]) => {
                const isActive = activeFilters.initiator_kind === value;
                return (
                  <Link
                    key={value}
                    href={filterHref(activeFilters, 'initiator_kind', value) as never}
                    aria-current={isActive ? ('true' as const) : undefined}
                    className={[
                      'inline-flex min-h-[36px] items-center rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]',
                      isActive
                        ? 'bg-[rgb(var(--brand-600))] text-white'
                        : 'bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--brand-50))] hover:text-[rgb(var(--brand-700))]',
                    ].join(' ')}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
          </fieldset>

          {/* Sector tag */}
          <fieldset>
            <legend className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
              Sector
            </legend>
            <div className="flex flex-wrap gap-2">
              {SECTOR_TAG_OPTIONS.map(([value, label]) => {
                const isActive = activeFilters.sector_tag === value;
                return (
                  <Link
                    key={value}
                    href={filterHref(activeFilters, 'sector_tag', value) as never}
                    aria-current={isActive ? ('true' as const) : undefined}
                    className={[
                      'inline-flex min-h-[36px] items-center rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]',
                      isActive
                        ? 'bg-[rgb(var(--brand-600))] text-white'
                        : 'bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--brand-50))] hover:text-[rgb(var(--brand-700))]',
                    ].join(' ')}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
          </fieldset>

          {/* Funding open toggle */}
          <fieldset>
            <legend className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
              Funding
            </legend>
            <div className="flex flex-wrap gap-2">
              {(() => {
                const isActive = activeFilters.funding_open === '1';
                return (
                  <Link
                    href={filterHref(activeFilters, 'funding_open', '1') as never}
                    aria-current={isActive ? ('true' as const) : undefined}
                    className={[
                      'inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]',
                      isActive
                        ? 'bg-[rgb(var(--brand-600))] text-white'
                        : 'bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--brand-50))] hover:text-[rgb(var(--brand-700))]',
                    ].join(' ')}
                  >
                    <HandCoins size={11} aria-hidden="true" />
                    Funding open
                  </Link>
                );
              })()}
            </div>
          </fieldset>

          {hasActiveFilters && (
            <div className="pt-1">
              <Link
                href="/missions"
                className="text-xs text-[rgb(var(--muted-foreground))] underline underline-offset-2 hover:text-[rgb(var(--foreground))]"
              >
                Clear all filters
              </Link>
            </div>
          )}
        </div>

        {/* ── Missions grid or empty state ── */}
        <section className="mt-8" aria-labelledby="missions-list-heading">
          <h2 id="missions-list-heading" className="text-lg font-semibold tracking-tight">
            {hasActiveFilters ? 'Filtered missions' : 'Active missions'}
            {missions.length > 0 && (
              <span className="ml-2 text-sm font-normal text-[rgb(var(--muted-foreground))]">
                ({missions.length})
              </span>
            )}
          </h2>

          {missions.length === 0 ? (
            /* ── Persona-shaped empty state ── */
            <div className="mt-6 max-w-xl rounded-2xl border border-dashed border-[rgb(var(--border))] bg-[rgb(var(--card))] p-8 text-center">
              <span
                className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[rgb(var(--muted))] text-[rgb(var(--brand-600))]"
                aria-hidden="true"
              >
                <Flame size={22} />
              </span>
              <h3 className="mt-4 text-base font-semibold">
                {hasActiveFilters ? 'No missions match these filters' : 'No active missions yet'}
              </h3>
              <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
                {hasActiveFilters
                  ? 'Try widening your filters — remove a scope or status to see more.'
                  : 'Missions launch when a community leader anchors a verified Solution Blueprint to a state-wide or national programme. Browse the templates to see what could become a Mission.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {hasActiveFilters ? (
                  <Link
                    href="/missions"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                  >
                    Clear filters
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/solution-blueprints"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                    >
                      Browse Solution Blueprints
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                    <Link
                      href="/action-circles"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[rgb(var(--border))] px-4 py-2.5 text-sm font-semibold hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                    >
                      Browse Action Circles
                    </Link>
                  </>
                )}
              </div>
            </div>
          ) : (
            /* ── Mission cards ── */
            <ul
              className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
              aria-label="Missions directory"
            >
              {missions.map((m) => (
                <li key={m.id}>
                  <Link
                    href={`/missions/${m.slug}` as never}
                    className="group flex h-full flex-col rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5 transition-colors hover:border-[rgb(var(--brand-300))] hover:bg-[rgb(var(--brand-50))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                  >
                    {/* Badges row */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {m.scope_layer && (
                        <span className="rounded-full bg-[rgb(var(--brand-50))] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[rgb(var(--brand-700))]">
                          {missionScopeLayerLabel(m.scope_layer)}
                        </span>
                      )}
                      <span
                        className={[
                          'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                          STATUS_COLORS[m.status] ?? 'bg-gray-100 text-gray-600',
                        ].join(' ')}
                      >
                        {STATUS_LABELS[m.status] ?? m.status}
                      </span>
                      {m.initiator_kind && (
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] text-gray-600">
                          {INITIATOR_LABELS[m.initiator_kind] ?? m.initiator_kind}
                        </span>
                      )}
                      {m.isFundingOpen && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          <HandCoins size={9} aria-hidden="true" />
                          Funding open
                        </span>
                      )}
                    </div>

                    {/* Name */}
                    <h3 className="mt-2.5 text-sm font-semibold leading-snug">{m.name}</h3>

                    {/* Description */}
                    {m.description_md && (
                      <p className="mt-1.5 line-clamp-2 text-xs text-[rgb(var(--muted-foreground))]">
                        {m.description_md}
                      </p>
                    )}

                    {/* Stats */}
                    <dl className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-xs text-[rgb(var(--muted-foreground))]">
                      <div className="flex items-center gap-1">
                        <Target size={11} aria-hidden="true" />
                        <dd>
                          {m.circle_count} {m.circle_count === 1 ? 'circle' : 'circles'}
                        </dd>
                      </div>
                      <div className="flex items-center gap-1">
                        <Users size={11} aria-hidden="true" />
                        <dd>
                          {m.member_count} {m.member_count === 1 ? 'member' : 'members'}
                        </dd>
                      </div>
                    </dl>

                    {/* Tags */}
                    {m.tags_cache.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1" aria-label="Tags">
                        {m.tags_cache.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded px-1.5 py-0.5 text-[10px] text-[rgb(var(--muted-foreground))] ring-1 ring-[rgb(var(--border))]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── Contextual coaching strip ── */}
        <div className="mt-12 rounded-xl border border-dashed border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
            How Missions work
          </p>
          <p className="mt-1 max-w-prose text-sm text-[rgb(var(--muted-foreground))]">
            A Mission is the strategic parent of one or more Action Circles. SevaLeaders anchor each
            circle to a verified Solution Blueprint and execute it locality-by-locality. Impact
            metrics roll up to the Mission so progress is visible at scale.
          </p>
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              {
                icon: BookOpen,
                title: 'For SevaPremi & Experts',
                body: 'Verify solution blueprints and follow missions that match your domain expertise.',
                href: '/solution-blueprints',
                cta: 'Browse templates',
              },
              {
                icon: Flame,
                title: 'For Leaders',
                body: 'Propose a Mission by anchoring a verified Solution Blueprint to a state-wide goal.',
                href: '/action-circles',
                cta: 'See Action Circles',
              },
              {
                icon: Users,
                title: 'For Connectors',
                body: 'Share a Mission with community leaders and stakeholders who have the reach to run circles.',
                href: '/problems',
                cta: 'Browse problems',
              },
            ].map(({ icon: Icon, title, body, href, cta }) => (
              <li
                key={title}
                className="rounded-xl border border-[rgb(var(--border))] bg-white p-4"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[rgb(var(--brand-50))] text-[rgb(var(--brand-600))]"
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <p className="text-sm font-semibold text-gray-900">{title}</p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-gray-600">{body}</p>
                <Link
                  href={href as never}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[rgb(var(--brand-600))] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                >
                  {cta}
                  <ArrowRight size={11} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
