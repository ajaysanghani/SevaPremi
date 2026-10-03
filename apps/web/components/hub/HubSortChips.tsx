// Server component — URL-driven sort chip strip.
// Renders recent | active | top as Link chips; preserves all other URL params.

import { Link } from '@/i18n/routing';
import type { HubSort } from '@/lib/hub/search';

export type HubSortChipsProps = {
  /** Locale-prefixed base path, e.g. /en/categories/infrastructure. */
  basePath: string;
  activeSort: HubSort;
  /** Params to carry through on every sort link (e.g. q, section). */
  preserveParams?: Record<string, string | undefined>;
};

const OPTIONS: { value: HubSort; label: string }[] = [
  { value: 'recent', label: 'Recent' },
  { value: 'active', label: 'Active' },
  { value: 'top', label: 'Top' },
];

function buildHref(
  basePath: string,
  sort: HubSort,
  preserveParams: Record<string, string | undefined> | undefined,
): string {
  const p = new URLSearchParams();
  if (preserveParams) {
    for (const [k, v] of Object.entries(preserveParams)) {
      if (v) p.set(k, v);
    }
  }
  // 'recent' is the default — no param needed
  if (sort !== 'recent') p.set('sort', sort);
  else p.delete('sort');
  const qs = p.toString();
  return `${basePath}${qs ? `?${qs}` : ''}`;
}

export function HubSortChips({ basePath, activeSort, preserveParams }: HubSortChipsProps) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label="Sort results">
      <span className="text-xs text-[rgb(var(--muted-foreground))]">Sort:</span>
      {OPTIONS.map((opt) => {
        const isActive = activeSort === opt.value;
        return (
          <Link
            key={opt.value}
            href={buildHref(basePath, opt.value, preserveParams) as never}
            prefetch={false}
            aria-current={isActive ? 'true' : undefined}
            className={[
              'inline-flex min-h-[36px] items-center rounded-full px-4 py-1 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400',
              isActive
                ? 'bg-emerald-700 text-white'
                : 'border border-[rgb(var(--border))] bg-[rgb(var(--background))] text-[rgb(var(--foreground))] hover:bg-[rgb(var(--muted))]',
            ].join(' ')}
          >
            {opt.label}
          </Link>
        );
      })}
    </div>
  );
}
