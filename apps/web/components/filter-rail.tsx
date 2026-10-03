import { Link } from '@/i18n/routing';
import { Check, ChevronDown, Filter } from 'lucide-react';

export type FilterOption = {
  slug: string;
  label: string;
  count?: number;
  /** Optional left-aligned tint class (`bg-emerald-100 text-emerald-800 …`). */
  tint?: string;
};

export type FilterGroup =
  | {
      id: string;
      label: string;
      mode: 'single';
      queryKey: string;
      options: ReadonlyArray<FilterOption>;
      active: string | undefined;
      showAll?: boolean;
      allLabel?: string;
      totalCount?: number;
    }
  | {
      id: string;
      label: string;
      mode: 'multi';
      queryKey: string;
      options: ReadonlyArray<FilterOption>;
      active: ReadonlyArray<string>;
      /** Multi groups never show an explicit "All" row — empty active = all. */
    };

export type FilterRailProps = {
  /** Page base path, e.g. `/problems`. */
  basePath: string;
  /** Query params to keep on every link (q, locality, view, etc). */
  preserveParams?: Record<string, string | undefined>;
  groups: ReadonlyArray<FilterGroup>;
  /** Aria label for the wrapping nav landmark. */
  ariaLabel: string;
  /** Section heading shown above the rail (defaults to "Filters"). */
  heading?: string;
  /** Mobile drawer summary text. Defaults to "Filters". */
  mobileSummary?: string;
};

/**
 * Server-rendered, URL-driven left-rail filter panel. Replaces
 * <FacetPillRow> across every list page so the filter shape reads
 * the same everywhere.
 *
 *  • lg+ : sticky aside on the left of the page content
 *  • <lg : <details> drawer that collapses by default
 *
 * Each option link rebuilds the URL from `preserveParams` + the
 * group's queryKey, so the rail is stateless on the client.
 */
export function FilterRail({
  basePath,
  preserveParams,
  groups,
  ariaLabel,
  heading = 'Filters',
  mobileSummary = 'Filters',
}: FilterRailProps) {
  const activeCount = countActive(groups);

  return (
    <>
      {/* ── Mobile (<lg): collapsed drawer ────────────────────────── */}
      <details
        className="group mb-4 rounded-2xl border border-[rgb(var(--border))] bg-white shadow-sm lg:hidden"
        aria-label={ariaLabel}
      >
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-[rgb(var(--foreground))]">
          <span className="inline-flex items-center gap-2">
            <Filter size={16} aria-hidden="true" />
            {mobileSummary}
            {activeCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-700 px-1.5 text-[11px] font-semibold text-white">
                {activeCount}
              </span>
            )}
          </span>
          <ChevronDown
            size={18}
            aria-hidden="true"
            className="transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="border-t border-[rgb(var(--border))] px-4 py-4">
          <FilterGroups groups={groups} basePath={basePath} preserveParams={preserveParams} />
        </div>
      </details>

      {/* ── lg+: sticky aside ─────────────────────────────────────── */}
      <aside
        aria-label={ariaLabel}
        className="hidden lg:sticky lg:top-24 lg:block lg:w-60 lg:shrink-0 lg:self-start"
      >
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
          {heading}
        </h2>
        <FilterGroups groups={groups} basePath={basePath} preserveParams={preserveParams} />
      </aside>
    </>
  );
}

function FilterGroups({
  groups,
  basePath,
  preserveParams,
}: {
  groups: ReadonlyArray<FilterGroup>;
  basePath: string;
  preserveParams?: Record<string, string | undefined>;
}) {
  return (
    <div className="space-y-6">
      {groups.map((g) =>
        g.mode === 'single' ? (
          <SingleGroup key={g.id} group={g} basePath={basePath} preserveParams={preserveParams} />
        ) : (
          <MultiGroup key={g.id} group={g} basePath={basePath} preserveParams={preserveParams} />
        ),
      )}
    </div>
  );
}

function SingleGroup({
  group,
  basePath,
  preserveParams,
}: {
  group: Extract<FilterGroup, { mode: 'single' }>;
  basePath: string;
  preserveParams?: Record<string, string | undefined>;
}) {
  const showAll = group.showAll ?? true;
  const allLabel = group.allLabel ?? 'All';

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
        {group.label}
      </p>
      <ul className="space-y-1">
        {showAll && (
          <li>
            <Link
              href={
                buildSingleHref({
                  basePath,
                  preserveParams,
                  queryKey: group.queryKey,
                  next: undefined,
                }) as never
              }
              prefetch={false}
              className={rowClass(!group.active)}
              aria-current={!group.active ? 'true' : undefined}
            >
              <span className="flex-1 truncate">{allLabel}</span>
              {typeof group.totalCount === 'number' && (
                <span className="ml-1.5 text-xs opacity-70">{group.totalCount}</span>
              )}
            </Link>
          </li>
        )}
        {group.options.map((opt) => {
          const isActive = group.active === opt.slug;
          return (
            <li key={opt.slug}>
              <Link
                href={
                  buildSingleHref({
                    basePath,
                    preserveParams,
                    queryKey: group.queryKey,
                    next: isActive ? undefined : opt.slug,
                  }) as never
                }
                prefetch={false}
                className={rowClass(isActive)}
                aria-current={isActive ? 'true' : undefined}
              >
                {opt.tint && (
                  <span
                    aria-hidden="true"
                    className={`mr-2 h-2.5 w-2.5 shrink-0 rounded-full ${opt.tint}`}
                  />
                )}
                <span className="flex-1 truncate">{opt.label}</span>
                {typeof opt.count === 'number' && (
                  <span className="ml-1.5 text-xs opacity-70">{opt.count}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MultiGroup({
  group,
  basePath,
  preserveParams,
}: {
  group: Extract<FilterGroup, { mode: 'multi' }>;
  basePath: string;
  preserveParams?: Record<string, string | undefined>;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
        {group.label}
      </p>
      <ul className="space-y-1">
        {group.options.map((opt) => {
          const isActive = group.active.includes(opt.slug);
          return (
            <li key={opt.slug}>
              <Link
                href={
                  buildMultiHref({
                    basePath,
                    preserveParams,
                    queryKey: group.queryKey,
                    active: group.active,
                    toggle: opt.slug,
                  }) as never
                }
                prefetch={false}
                className={rowClass(isActive)}
                aria-pressed={isActive ? 'true' : 'false'}
              >
                <span
                  aria-hidden="true"
                  className={[
                    'mr-2 grid h-4 w-4 shrink-0 place-items-center rounded border',
                    isActive
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-[rgb(var(--border))] bg-white',
                  ].join(' ')}
                >
                  {isActive && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                </span>
                <span className="flex-1 truncate">{opt.label}</span>
                {typeof opt.count === 'number' && (
                  <span className="ml-1.5 text-xs opacity-70">{opt.count}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function rowClass(active: boolean): string {
  return [
    'flex min-h-[36px] items-center rounded-lg px-2.5 py-1.5 text-sm transition',
    active
      ? 'bg-emerald-50 font-semibold text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-100'
      : 'text-[rgb(var(--foreground))] hover:bg-[rgb(var(--muted))]',
  ].join(' ');
}

function countActive(groups: ReadonlyArray<FilterGroup>): number {
  let n = 0;
  for (const g of groups) {
    if (g.mode === 'single') {
      if (g.active) n += 1;
    } else {
      n += g.active.length;
    }
  }
  return n;
}

function buildBaseParams(
  preserveParams: Record<string, string | undefined> | undefined,
): URLSearchParams {
  const p = new URLSearchParams();
  if (preserveParams) {
    for (const [k, v] of Object.entries(preserveParams)) {
      if (v) p.set(k, v);
    }
  }
  return p;
}

function buildSingleHref(args: {
  basePath: string;
  preserveParams?: Record<string, string | undefined>;
  queryKey: string;
  next: string | undefined;
}): string {
  const p = buildBaseParams(args.preserveParams);
  if (args.next) p.set(args.queryKey, args.next);
  else p.delete(args.queryKey);
  const qs = p.toString();
  return `${args.basePath}${qs ? `?${qs}` : ''}`;
}

function buildMultiHref(args: {
  basePath: string;
  preserveParams?: Record<string, string | undefined>;
  queryKey: string;
  active: ReadonlyArray<string>;
  toggle: string;
}): string {
  const set = new Set(args.active);
  if (set.has(args.toggle)) set.delete(args.toggle);
  else set.add(args.toggle);
  const next = Array.from(set);
  const p = buildBaseParams(args.preserveParams);
  if (next.length > 0) p.set(args.queryKey, next.join(','));
  else p.delete(args.queryKey);
  const qs = p.toString();
  return `${args.basePath}${qs ? `?${qs}` : ''}`;
}
