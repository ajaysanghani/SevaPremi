import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Target, Users, ArrowRight, ArrowLeft, Plus, MapPin } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { PageLocationBar } from '@/components/page-location-bar';
import { SectionCrossLinks } from '@/components/section-cross-links';
import {
  getPublicActionCircles,
  getActionCirclesForProblem,
} from '@/lib/action-circles/get-public-action-circles';
import { getProblemRefBySlug } from '@/lib/problems/get-problem-ref';
import { getSelectedLocation } from '@/lib/location-cookie';
import { formatDistance } from '@/lib/events/geo-distance';

// Action Circles serve SevaLeaders running solutions and members who join them.
// Any SevaPremi can create one (and becomes a SevaLeader on creation).
export const personas = ['sevapremi', 'leader', 'expert', 'connector'] as const;

const STATUS_LABELS: Record<string, string> = {
  recruiting: 'Recruiting',
  running: 'Active',
  stalled: 'Needs help',
  completed: 'Completed',
};

const STATUS_COLORS: Record<string, string> = {
  recruiting: 'bg-blue-50 text-blue-700',
  running: 'bg-emerald-50 text-emerald-700',
  stalled: 'bg-amber-50 text-amber-700',
  completed: 'bg-gray-100 text-gray-600',
};

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ problem?: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { problem } = await searchParams;
  const canonical = `/${locale}/action-circles`;
  return {
    title: 'Action Circles — mission teams solving real problems | SevaPremi',
    description:
      'Find or start an Action Circle — a small team anchored to a verified Solution Blueprint, executing it in one locality with subprojects, milestones, and tasks.',
    // The ?problem= lens is a filtered slice; keep it out of the index.
    robots: problem ? { index: false, follow: true } : undefined,
    alternates: {
      canonical,
      languages: { 'en-IN': '/en/action-circles' },
    },
    openGraph: {
      title: 'Action Circles on SevaPremi',
      description:
        'Small teams solving real community problems — find one near you or start your own.',
      url: canonical,
      type: 'website',
    },
  };
}

export default async function ActionCirclesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ problem?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const { problem } = await searchParams;

  // Funnel scope: ?problem=<slug> narrows to circles working on that problem.
  // Action Circles are local, so we order them near→far from the viewer's
  // selected location (sp_loc cookie). No location set → newest-first.
  const problemRef = problem ? await getProblemRefBySlug(problem, locale) : null;
  const viewerLoc = problemRef ? await getSelectedLocation() : null;
  const viewerPoint = viewerLoc ? { lat: viewerLoc.lat, lng: viewerLoc.lng } : null;
  const circles = problemRef
    ? await getActionCirclesForProblem(problemRef.id, viewerPoint)
    : await getPublicActionCircles();

  const newCircleHref = problemRef
    ? `/action-circles/new?problem=${problemRef.id}`
    : '/action-circles/new';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Action Circles on SevaPremi',
    itemListElement: circles.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-7xl px-6 py-10">
        {/* ── Hero ── */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--brand-600))]">
              Action Circles
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Small teams solving real problems
            </h1>
            <p className="mt-2 text-base text-[rgb(var(--muted-foreground))]">
              An Action Circle anchors to a verified Solution Blueprint and executes it in one
              locality — subprojects, milestones, and SevaLeaders driving it forward.
            </p>
          </div>
          <Link
            href={newCircleHref as never}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
          >
            <Plus size={15} aria-hidden="true" />
            Start a circle
          </Link>
        </header>

        {problemRef && (
          <div className="mt-6 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--brand-600))]">
              Action circles for this problem
            </p>
            <h2 className="mt-1 text-base font-semibold">{problemRef.title}</h2>
            <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
              Action Circles are local. Join a team already working on this, or start one for your
              locality — multiple teams and NGOs can rally around the same problem.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href={newCircleHref as never}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
              >
                <Plus size={15} aria-hidden="true" />
                Start a circle
              </Link>
              <Link
                href={`/problems/${problemRef.slug}` as never}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[rgb(var(--border))] px-4 py-2.5 text-sm font-semibold hover:bg-[rgb(var(--card))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
              >
                <ArrowLeft size={15} aria-hidden="true" />
                Back to problem
              </Link>
            </div>
          </div>
        )}

        <PageLocationBar />

        <section className="mt-8" aria-labelledby="circles-list-heading">
          <h2 id="circles-list-heading" className="text-lg font-semibold tracking-tight">
            Open circles
          </h2>

          {circles.length === 0 ? (
            /* ── Persona-shaped empty state ── */
            <div className="mt-6 max-w-xl rounded-2xl border border-dashed border-[rgb(var(--border))] bg-[rgb(var(--card))] p-8 text-center">
              <span
                className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[rgb(var(--muted))] text-[rgb(var(--brand-600))]"
                aria-hidden="true"
              >
                <Target size={22} />
              </span>
              <h3 className="mt-4 text-base font-semibold">No circles recruiting yet</h3>
              <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
                Action Circles launch from verified Solution Blueprints. Browse the templates, pick
                one relevant to your locality, and be the first SevaLeader to start a circle around
                it.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link
                  href="/solution-blueprints"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                >
                  Browse Solution Blueprints
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link
                  href={newCircleHref as never}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[rgb(var(--border))] px-4 py-2.5 text-sm font-semibold hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                >
                  Start a circle
                </Link>
              </div>
            </div>
          ) : (
            /* ── Circle cards ── */
            <ul
              className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
              aria-label="Action Circles directory"
            >
              {circles.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/action-circles/${c.slug}` as never}
                    className="group flex h-full flex-col rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5 transition-colors hover:border-[rgb(var(--brand-300))] hover:bg-[rgb(var(--brand-50))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold leading-snug">{c.name}</h3>
                      <span
                        className={[
                          'shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                          STATUS_COLORS[c.status] ?? 'bg-gray-100 text-gray-600',
                        ].join(' ')}
                      >
                        {STATUS_LABELS[c.status] ?? c.status}
                      </span>
                    </div>

                    {c.description_md && (
                      <p className="mt-2 line-clamp-3 text-sm text-[rgb(var(--muted-foreground))]">
                        {c.description_md}
                      </p>
                    )}

                    <dl className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-xs text-[rgb(var(--muted-foreground))]">
                      <div className="flex items-center gap-1.5">
                        <Users size={12} aria-hidden="true" />
                        <dd>
                          {c.member_count} {c.member_count === 1 ? 'member' : 'members'}
                        </dd>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Target size={12} aria-hidden="true" />
                        <dd>{c.changeleader_count} SevaLeaders</dd>
                      </div>
                      {c.distance_km != null && (
                        <div className="flex items-center gap-1.5">
                          <MapPin size={12} aria-hidden="true" />
                          <dd>{formatDistance(c.distance_km)} away</dd>
                        </div>
                      )}
                    </dl>

                    {c.org_count != null && c.org_count > 0 && (
                      <div className="mt-3 flex items-center gap-2 border-t border-[rgb(var(--border))] pt-3">
                        <span className="flex -space-x-1.5" aria-hidden="true">
                          {c.orgs?.map((o) => (
                            <span
                              key={o.id}
                              title={o.name}
                              className="flex h-6 w-6 items-center justify-center rounded-full border border-[rgb(var(--card))] bg-[rgb(var(--muted))] text-[10px] font-semibold text-[rgb(var(--muted-foreground))]"
                            >
                              {o.name.charAt(0).toUpperCase()}
                            </span>
                          ))}
                        </span>
                        <span className="text-xs text-[rgb(var(--muted-foreground))]">
                          {c.org_count === 1 ? '1 org backing' : `${c.org_count} orgs backing`}
                        </span>
                      </div>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-10 max-w-prose rounded-lg bg-[rgb(var(--muted))] p-4 text-sm text-[rgb(var(--muted-foreground))]">
            Any SevaPremi member can start an Action Circle — and becomes a SevaLeader when they do.
            Browse a verified Solution Blueprint to get started.
          </p>
        </section>

        <SectionCrossLinks current="circle" />
      </div>
    </>
  );
}
