import { Link } from '@/i18n/routing';

export type Facet = {
  /** Stable slug used in the URL query value. */
  slug: string;
  /** Display label shown on the pill. */
  label: string;
  /** Optional badge count rendered as faded suffix. */
  count?: number;
};

/**
 * Server-rendered pill row used by every top-nav section that exposes a
 * categorical facet (/solvers' kind pills are the visual reference).
 *
 * Hrefs are built from `basePath` + `preserveParams` + the active facet,
 * so links survive a share, the "All" pill restores the unfiltered view,
 * and pages combining two facets (e.g. /circles with scope + subproject)
 * can render the component twice with different `queryKey`s.
 */
export function FacetPillRow({
  facets,
  activeSlug,
  ariaLabel,
  basePath,
  preserveParams,
  queryKey = 'kind',
  showAll = true,
  allLabel = 'All',
  totalCount,
  groupLabel,
}: {
  facets: ReadonlyArray<Facet>;
  activeSlug: string | undefined;
  ariaLabel: string;
  basePath: string;
  preserveParams?: Record<string, string | undefined>;
  queryKey?: string;
  showAll?: boolean;
  allLabel?: string;
  totalCount?: number;
  /** Optional small caption to the left of the pills (e.g. "Scope"). */
  groupLabel?: string;
}) {
  function buildHref(slug: string | undefined): string {
    const p = new URLSearchParams();
    if (preserveParams) {
      for (const [k, v] of Object.entries(preserveParams)) {
        if (v) p.set(k, v);
      }
    }
    if (slug) p.set(queryKey, slug);
    else p.delete(queryKey);
    const qs = p.toString();
    return `${basePath}${qs ? `?${qs}` : ''}`;
  }

  return (
    <nav aria-label={ariaLabel} className="-mx-1 mt-4 flex flex-wrap items-center gap-2">
      {groupLabel && (
        <span className="ml-1 text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
          {groupLabel}
        </span>
      )}
      {showAll && (
        <Link
          href={buildHref(undefined) as never}
          prefetch={false}
          className={pillClass(!activeSlug)}
        >
          {allLabel}
          {typeof totalCount === 'number' && (
            <span className="ml-1.5 text-xs opacity-70">{totalCount}</span>
          )}
        </Link>
      )}
      {facets.map((f) => {
        const isActive = activeSlug === f.slug;
        return (
          <Link
            key={f.slug}
            href={buildHref(isActive ? undefined : f.slug) as never}
            prefetch={false}
            className={pillClass(isActive)}
          >
            {f.label}
            {typeof f.count === 'number' && (
              <span className="ml-1.5 text-xs opacity-70">{f.count}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function pillClass(active: boolean): string {
  return [
    'inline-flex min-h-[40px] items-center rounded-full border px-3.5 py-1.5 text-sm transition',
    active
      ? 'border-emerald-700 bg-emerald-700 text-white'
      : 'border-[rgb(var(--border))] bg-white text-[rgb(var(--foreground))] hover:bg-emerald-50',
  ].join(' ');
}
