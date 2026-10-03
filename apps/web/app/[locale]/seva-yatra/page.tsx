import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { JsonLd } from '@/components/json-ld';
import { alternatesFor, canonicalUrl } from '@/lib/seo/canonical';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { WaitlistLinks } from '@/components/waitlist-links';
import { SEVA_YATRA_CATEGORIES, yatraCount } from '@/lib/seva-yatra/taxonomy';
import { SevaYatraTaxonomy } from './_components/Taxonomy';
import { FilterRail, type FilterGroup } from '@/components/filter-rail';

// SevaYatra is the platform's "trip-as-learning" bet. Every persona can
// take a yatra (or send one), so the route declares the full set per
// hard rule 11.
export const personas = PERSONA_KEYS;

// Build once, revalidate daily — taxonomy changes editorially, not
// transactionally. A day of staleness is fine.
export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'comingSoon.sevaYatra' });
  return {
    title: t('seoTitle'),
    description: t('seoDescription'),
    alternates: alternatesFor(locale, '/seva-yatra'),
  };
}

export default async function SevaYatraPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ kind?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'comingSoon.sevaYatra' });
  const total = yatraCount();

  const filters = await searchParams;
  const validSlugs = new Set(SEVA_YATRA_CATEGORIES.map((c) => c.slug));
  const activeKind = filters.kind && validSlugs.has(filters.kind) ? filters.kind : undefined;

  const filterGroups: FilterGroup[] = [
    {
      id: 'kind',
      label: 'Category',
      mode: 'single',
      queryKey: 'kind',
      options: SEVA_YATRA_CATEGORIES.map((c) => ({
        slug: c.slug,
        label: c.label_en,
        count: c.topics.length,
      })),
      active: activeKind,
      allLabel: 'All',
      totalCount: total,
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
          url: canonicalUrl(locale, '/seva-yatra'),
          isPartOf: { '@type': 'WebSite', name: 'SevaPremi' },
        }}
      />
      {/* ── Header ─────────────────────────────────────────────── */}
      <header className="mx-auto max-w-3xl px-6 pb-10 pt-16 text-center sm:pt-20">
        <h1 className="text-4xl font-bold tracking-tight text-emerald-900 sm:text-5xl">
          {t('title')}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-gray-700">{t('body')}</p>
        <p className="mt-3 text-sm text-emerald-800">
          {t('roadmapTeaser', { count: total, categories: 8 })}
        </p>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row">
          <FilterRail
            basePath="/seva-yatra"
            groups={filterGroups}
            ariaLabel="Filter SevaYatra by category"
            heading="Filters"
            mobileSummary="Filters"
          />

          <div className="min-w-0 flex-1">
            <SevaYatraTaxonomy locale={locale} activeKind={activeKind} />
          </div>
        </div>
      </div>

      {/* ── Waitlist CTA ───────────────────────────────────────── */}
      <section
        aria-labelledby="seva-yatra-waitlist-heading"
        className="mx-auto mt-12 max-w-2xl rounded-2xl border border-emerald-100 bg-white px-6 py-10 text-center shadow-sm sm:px-10"
      >
        <h2
          id="seva-yatra-waitlist-heading"
          className="text-2xl font-semibold tracking-tight text-gray-900"
        >
          {t('waitlistHeading')}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-gray-600">{t('waitlistBody')}</p>
        <div className="mt-6">
          <WaitlistLinks topic="seva-yatra" label="Seva Yatra" />
        </div>
      </section>
    </main>
  );
}
