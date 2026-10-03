// Layout wrapper for a single hub section (RSC-safe, zero data fetching).
// Callers wrap async section components in <Suspense fallback={<HubSectionSkeleton />}>
// to stream each section independently — same pattern as ProfileCirclesSection.

import type { ReactNode } from 'react';
import { HubSectionHeader, EmptyStateCoach } from '@sevapremi/ui';

export type HubSectionProps = {
  title: string;
  count: number;
  viewAllHref: string;
  viewAllLabel?: string;
  emptyMessage: string;
  emptyCtaLabel?: string;
  emptyCtaHref?: string;
  children?: ReactNode;
};

export function HubSection({
  title,
  count,
  viewAllHref,
  viewAllLabel,
  emptyMessage,
  emptyCtaLabel,
  emptyCtaHref,
  children,
}: HubSectionProps) {
  return (
    <section aria-label={title} className="border-t border-[rgb(var(--border))]">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <HubSectionHeader
          title={title}
          count={count}
          viewAllHref={viewAllHref}
          viewAllLabel={viewAllLabel}
        />
        {children && count > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
        ) : (
          <EmptyStateCoach message={emptyMessage} ctaLabel={emptyCtaLabel} ctaHref={emptyCtaHref} />
        )}
      </div>
    </section>
  );
}

// Skeleton shown while a section's async data loads.
export function HubSectionSkeleton({ title }: { title?: string }) {
  return (
    <section
      aria-label={title ?? 'Loading section'}
      className="border-t border-[rgb(var(--border))]"
    >
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="animate-pulse space-y-4" aria-hidden="true">
          <div className="flex items-center justify-between">
            <div className="h-5 w-32 rounded bg-[rgb(var(--muted))]" />
            <div className="h-4 w-16 rounded bg-[rgb(var(--muted))]" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-20 rounded-xl bg-[rgb(var(--muted))]" />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
