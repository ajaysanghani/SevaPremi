import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { JsonLd } from '@/components/json-ld';
import { canonicalUrl } from '@/lib/seo/canonical';
import { pageMetadata } from '@/lib/seo/page';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { WaitlistLinks } from '@/components/waitlist-links';
import { SWAVIKAS_CATEGORIES, programCount } from '@/lib/samaj-vikas/programs';
import { LEARNING_TRACKS } from '@/lib/samaj-vikas/learning-tracks';
import { SamajVikasCatalog } from './_components/Catalog';
import { LearningTracks } from './_components/LearningTracks';
import { FilterRail, type FilterGroup } from '@/components/filter-rail';

// Samaj Vikas — the platform's life-skills learning shelf. Every persona
// is a learner here (parent, citizen, donor, expert all show up), so the
// route declares the full persona set per hard rule 11.
export const personas = PERSONA_KEYS;

// Catalog is editorial content; daily revalidate matches the Sahayog Bazaar /
// SevaYatra pattern and keeps the page cheap.
export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'comingSoon.swaVikas' });
  return pageMetadata({
    locale,
    path: '/samaj-vikas',
    title: 'Samaj Vikas: life-skills programmes and learning tracks',
    description: t('seoDescription'),
  });
}

export default async function SamajVikasPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ kind?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'comingSoon.swaVikas' });
  const totalPrograms = programCount();

  const filters = await searchParams;
  const validSlugs = new Set(SWAVIKAS_CATEGORIES.map((c) => c.slug));
  const activeKind = filters.kind && validSlugs.has(filters.kind) ? filters.kind : undefined;

  const filterGroups: FilterGroup[] = [
    {
      id: 'kind',
      label: 'Category',
      mode: 'single',
      queryKey: 'kind',
      options: SWAVIKAS_CATEGORIES.map((c) => ({
        slug: c.slug,
        label: c.label_en,
        count: c.programs.length,
      })),
      active: activeKind,
      allLabel: 'All',
      totalCount: totalPrograms,
    },
  ];

  return (
    <main className="bg-gradient-to-b from-emerald-50/60 via-white to-white pb-20">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: t('seoTitle'),
          description: t('seoDescription'),
          url: canonicalUrl(locale, '/samaj-vikas'),
          isPartOf: { '@type': 'WebSite', name: 'SevaPremi' },
          hasPart: {
            '@type': 'ItemList',
            name: 'Samaj Vikas learning tracks',
            url: `${canonicalUrl(locale, '/samaj-vikas')}#learning-tracks`,
            numberOfItems: LEARNING_TRACKS.length,
            itemListElement: LEARNING_TRACKS.map((track, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: track.label_en,
              url: `${canonicalUrl(locale, '/samaj-vikas')}#${track.slug}`,
            })),
          },
        }}
      />
      {/* ── Header ─────────────────────────────────────────────── */}
      <header className="mx-auto max-w-3xl px-6 pb-10 pt-16 text-center sm:pt-20">
        <h1 className="text-4xl font-bold tracking-tight text-emerald-900 sm:text-5xl">
          {t('title')}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-gray-700">{t('body')}</p>
        <p className="mt-3 text-sm text-emerald-800">
          {t('roadmapTeaser', {
            count: totalPrograms,
            categories: SWAVIKAS_CATEGORIES.length,
          })}
        </p>
        <p className="mt-2 text-sm text-gray-700">
          Looking for a topic rather than a course?{' '}
          <a
            href="#learning-tracks"
            className="font-medium text-emerald-800 underline underline-offset-4"
          >
            Browse 200 topics in the learning tracks
          </a>
        </p>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row">
          <FilterRail
            basePath="/samaj-vikas"
            groups={filterGroups}
            ariaLabel="Filter Samaj Vikas by category"
            heading="Filters"
            mobileSummary="Filters"
          />

          <div className="min-w-0 flex-1">
            <SamajVikasCatalog locale={locale} activeKind={activeKind} />
          </div>
        </div>
      </div>

      <LearningTracks />

      {/* ── Waitlist CTA ───────────────────────────────────────── */}
      <section
        aria-labelledby="swa-vikas-waitlist-heading"
        className="mx-auto mt-12 max-w-2xl rounded-2xl border border-emerald-100 bg-white px-6 py-10 text-center shadow-sm sm:px-10"
      >
        <h2
          id="swa-vikas-waitlist-heading"
          className="text-2xl font-semibold tracking-tight text-gray-900"
        >
          {t('waitlistHeading')}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-gray-600">{t('waitlistBody')}</p>
        <div className="mt-6">
          <WaitlistLinks topic="swa-vikas" label="Samaj Vikas" />
        </div>
      </section>
    </main>
  );
}
