import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { EmptyStateCoach } from '@sevapremi/ui';
import {
  getChaptersForFormat,
  type CircleFormat,
  type FormatChapter,
} from '@/lib/circle-formats/get-formats';
import { getSelectedLocation } from '@/lib/location-cookie';
import { parseChapterFilters } from '@/lib/circle-formats/filter-params';
import { ChapterFilters } from './chapter-filters';
import { ChapterList } from './chapter-list';
import { LocationRefresh } from './location-refresh';
import { formatIcon } from './format-icons';

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

function applyFilters(
  all: FormatChapter[],
  f: { state?: string; district?: string; radius?: number },
): FormatChapter[] {
  return all.filter(
    (c) =>
      (!f.state || c.state_slug === f.state) &&
      (!f.district || c.district_slug === f.district) &&
      (f.radius == null || c.distance_m == null || c.distance_m <= f.radius * 1000),
  );
}

/**
 * Shared body for a format-detail page: header + State/District filter rail +
 * near→far chapter list. Used by both Sneh Milan and Samaj Vikas detail routes.
 */
export async function FormatDetailBody({
  format,
  locale,
  basePath,
  indexHref,
  indexLabel,
  searchParams,
}: {
  format: CircleFormat;
  locale: string;
  basePath: string; // no locale, e.g. /sneh-milan/formats
  indexHref: string; // no locale, e.g. /sneh-milan
  indexLabel: string;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const filters = parseChapterFilters(searchParams);
  const loc = await getSelectedLocation();

  const all = await getChaptersForFormat(format.id, {
    lat: loc?.lat ?? null,
    lng: loc?.lng ?? null,
  });
  const chapters = applyFilters(all, filters);
  const Icon = formatIcon(format.icon);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${format.name} — circles across India`,
    numberOfItems: chapters.length,
    itemListElement: chapters.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      url: `${baseUrl}/${locale}/local-circles/${c.slug}`,
    })),
  };

  const detailBase = `${basePath}/${format.slug}`;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LocationRefresh />

      <div className="mx-auto max-w-7xl px-6 py-10">
        <Link
          href={`/${locale}${indexHref}`}
          className="text-ink-muted hover:text-ink inline-flex items-center gap-1 text-sm"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          {indexLabel}
        </Link>

        <header className="mt-4 max-w-2xl">
          <span className="bg-brand-50 text-brand-700 flex size-12 items-center justify-center rounded-full">
            <Icon className="size-6" aria-hidden="true" />
          </span>
          <h1 className="font-display mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
            {format.name}
          </h1>
          {format.tagline ? (
            <p className="text-ink-muted mt-2 text-base">{format.tagline}</p>
          ) : null}
          {format.description_md ? (
            <p className="text-ink-muted mt-3 max-w-prose text-sm">{format.description_md}</p>
          ) : null}
          <p className="text-ink-muted mt-4 text-sm">
            {loc
              ? `Showing ${format.name} circles nearest to ${loc.label} first.`
              : `Set your location in the top bar to sort ${format.name} circles by distance.`}
          </p>
        </header>

        <div className="mt-8 flex flex-col gap-8 lg:flex-row">
          {all.length > 0 ? (
            <ChapterFilters chapters={all} selected={filters} basePath={detailBase} />
          ) : null}

          <div className="min-w-0 flex-1">
            {all.length === 0 ? (
              <EmptyStateCoach
                message={`No ${format.name} circle has started yet. Be the first — host one in your neighbourhood and neighbours nearby can join.`}
                ctaLabel={`Start a ${format.name}`}
                ctaHref={`/${locale}/local-circles/new?format=${format.slug}`}
              />
            ) : chapters.length === 0 ? (
              <div className="border-border bg-surface-sunken rounded-xl border border-dashed px-6 py-8 text-center">
                <p className="text-ink-muted text-sm">
                  No {format.name} circles match this filter.{' '}
                  <Link
                    href={`/${locale}${detailBase}`}
                    className="text-brand-700 font-semibold underline"
                  >
                    Clear filters
                  </Link>{' '}
                  to see all {all.length}.
                </p>
              </div>
            ) : (
              <ChapterList chapters={chapters} locale={locale} />
            )}
          </div>
        </div>
      </div>
    </>
  );
}
