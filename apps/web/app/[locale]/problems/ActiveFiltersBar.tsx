import { getTranslations } from 'next-intl/server';
import { X } from 'lucide-react';
import { Link } from '@/i18n/routing';

export type FilterState = {
  category?: string;
  status?: string;
  sort?: string;
  q?: string;
  view?: string;
  locality?: string;
  needs_verification?: string;
  tag?: string;
};

type ChipKind = 'category' | 'status' | 'search' | 'locality' | 'needsVerification' | 'tag';

function buildHref(current: FilterState, overrides: Partial<FilterState>): string {
  const merged = { ...current, ...overrides };
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (v) params.set(k, v);
  }
  const qs = params.toString();
  return `/problems${qs ? `?${qs}` : ''}`;
}

export async function ActiveFiltersBar({
  filters,
  effectiveLocality,
  localitySource,
  categoryLabel,
  statusLabel,
  tagLabel,
}: {
  filters: FilterState;
  effectiveLocality: string;
  localitySource: 'url' | 'cookie' | 'none';
  categoryLabel: (value: string) => string;
  statusLabel: (value: string) => string;
  tagLabel: (value: string) => string;
}) {
  const t = await getTranslations('problems.activeFilters');

  type Chip = { key: string; kind: ChipKind; label: string; clearHref: string };
  const chips: Chip[] = [];

  if (filters.category) {
    chips.push({
      key: 'category',
      kind: 'category',
      label: t('chip.category', { value: categoryLabel(filters.category) }),
      clearHref: buildHref(filters, { category: undefined }),
    });
  }
  if (filters.status) {
    const value = filters.status
      .split(',')
      .map((s) => statusLabel(s.trim()))
      .join(', ');
    chips.push({
      key: 'status',
      kind: 'status',
      label: t('chip.status', { value }),
      clearHref: buildHref(filters, { status: undefined }),
    });
  }
  if (filters.q) {
    chips.push({
      key: 'q',
      kind: 'search',
      label: t('chip.search', { value: filters.q }),
      clearHref: buildHref(filters, { q: undefined }),
    });
  }

  // Locality: URL-driven shows "Locality contains: X"; cookie-driven shows
  // "Locality: X (from nav)". Both clear to ?locality= (empty string) so the
  // page-level resolver treats it as "user explicitly cleared".
  if (effectiveLocality) {
    chips.push({
      key: 'locality',
      kind: 'locality',
      label:
        localitySource === 'cookie'
          ? t('chip.localityFromNav', { value: effectiveLocality })
          : t('chip.locality', { value: effectiveLocality }),
      clearHref: buildHref(filters, { locality: '' as unknown as string }),
    });
  }

  if (filters.needs_verification === '1') {
    chips.push({
      key: 'needs_verification',
      kind: 'needsVerification',
      label: t('chip.needsVerification'),
      clearHref: buildHref(filters, { needs_verification: undefined }),
    });
  }

  // Multi-tag: one chip per tag. Removing a chip drops only that tag.
  if (filters.tag) {
    const allTags = filters.tag
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const slug of allTags) {
      const remaining = allTags.filter((t) => t !== slug);
      chips.push({
        key: `tag:${slug}`,
        kind: 'tag',
        label: t('chip.tag', { value: tagLabel(slug) }),
        clearHref: buildHref(filters, {
          tag: remaining.length > 0 ? remaining.join(',') : undefined,
        }),
      });
    }
  }

  if (chips.length === 0) return null;

  // "Clear all" preserves only sort + view (cosmetic state, not filter state).
  // Locality must be set to '' (empty) so cookie fallback is also disabled.
  const clearAllHref = buildHref(
    {},
    { sort: filters.sort, view: filters.view, locality: '' as unknown as string },
  );

  return (
    <div
      aria-label={t('label')}
      className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-[rgb(var(--muted))] px-3 py-2"
    >
      <span className="text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
        {t('label')}
      </span>
      {chips.map((chip) => (
        <Link
          key={chip.key}
          href={chip.clearHref}
          aria-label={`${t('remove')}: ${chip.label}`}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-1.5 text-xs font-medium text-[rgb(var(--foreground))] hover:bg-[rgb(var(--muted))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-600))]"
        >
          <span>{chip.label}</span>
          <X size={14} aria-hidden="true" />
        </Link>
      ))}
      {chips.length > 1 && (
        <Link
          href={clearAllHref}
          className="ml-auto inline-flex min-h-11 items-center rounded-full px-3 py-1.5 text-xs font-medium text-[rgb(var(--muted-foreground))] underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-600))]"
        >
          {t('clearAll')}
        </Link>
      )}
    </div>
  );
}
