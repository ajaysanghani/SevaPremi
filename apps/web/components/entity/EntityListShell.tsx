import type { ReactNode } from 'react';
import { FilterRail, type FilterRailProps } from '@/components/filter-rail';

export type EntityListShellProps = {
  /** Page hero / heading block rendered above the two-column body. */
  hero?: ReactNode;
  /** Filter rail config. Omit for an unfiltered list. */
  filters?: FilterRailProps;
  /** The resolved cards (or any nodes) to render in the grid. */
  children: ReactNode;
  /** Shown instead of the grid when there are no items. Must coach (HR11). */
  emptyState?: ReactNode;
  /** True when `children` is empty so the shell renders `emptyState`. */
  isEmpty?: boolean;
  /** Optional pagination / "load more" footer. */
  footer?: ReactNode;
};

/**
 * Standardized, mobile-first index layout shared by every entity directory
 * (people, organizations, future entity types). Sticky filter rail on lg+,
 * collapsible drawer below — both supplied by <FilterRail>. The card grid
 * reflows 1 → 2 → 3 columns and never hides content on mobile (HR mobile-first).
 */
export function EntityListShell({
  hero,
  filters,
  children,
  emptyState,
  isEmpty,
  footer,
}: EntityListShellProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {hero && <div className="mb-6">{hero}</div>}

      <div className="lg:flex lg:gap-8">
        {filters && <FilterRail {...filters} />}

        <div className="min-w-0 flex-1">
          {isEmpty ? (
            <div className="rounded-2xl border border-dashed border-[rgb(var(--border))] bg-[rgb(var(--muted))]/40 p-8 text-center">
              {emptyState}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
          )}
          {footer && <div className="mt-8">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
