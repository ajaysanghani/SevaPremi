import type { Metadata } from 'next';
import { JsonLd } from '@/components/json-ld';
import { alternatesFor, canonicalUrl } from '@/lib/seo/canonical';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { WaitlistLinks } from '@/components/waitlist-links';
import { learnTopicCount } from '@/lib/learn-and-grow/taxonomy';
import { LearnAndGrowTaxonomy } from './_components/Taxonomy';

// Learn-and-Grow lands the platform's lifelong-learning bet: tutorials,
// skill-shares, mentor-led modules. Every persona is a learner here, so
// the route declares the full set per hard rule 11.
export const personas = PERSONA_KEYS;

// Build once, revalidate daily — the taxonomy changes editorially, not
// transactionally. A day of staleness is fine.
export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'comingSoon.learnAndGrow' });
  return {
    title: t('seoTitle'),
    description: t('seoDescription'),
    alternates: alternatesFor(locale, '/coming-soon/learn-and-grow'),
  };
}

export default async function LearnAndGrowPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'comingSoon.learnAndGrow' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });
  const totalTopics = learnTopicCount();

  return (
    <main className="bg-gradient-to-b from-emerald-50/60 via-white to-white pb-20">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: t('seoTitle'),
          description: t('seoDescription'),
          url: canonicalUrl(locale, '/coming-soon/learn-and-grow'),
          isPartOf: { '@type': 'WebSite', name: 'SevaPremi' },
        }}
      />
      {/* ── Header ─────────────────────────────────────────────── */}
      <header className="mx-auto max-w-3xl px-6 pb-10 pt-16 text-center sm:pt-20">
        <span className="bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-100 inline-flex rounded-full px-3 py-1 text-xs font-medium uppercase tracking-widest">
          {tCommon('comingSoon')}
        </span>
        <h1 className="mt-6 text-4xl font-bold tracking-tight text-emerald-900 sm:text-5xl">
          {t('title')}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-gray-700">{t('body')}</p>
        <p className="mt-3 text-sm text-emerald-800">
          {t('roadmapTeaser', { count: totalTopics, categories: 10 })}
        </p>
      </header>

      {/* ── Taxonomy ───────────────────────────────────────────── */}
      <LearnAndGrowTaxonomy locale={locale} />

      {/* ── Waitlist CTA ───────────────────────────────────────── */}
      <section
        aria-labelledby="learn-waitlist-heading"
        className="mx-auto mt-12 max-w-2xl rounded-2xl border border-emerald-100 bg-white px-6 py-10 text-center shadow-sm sm:px-10"
      >
        <h2
          id="learn-waitlist-heading"
          className="text-2xl font-semibold tracking-tight text-gray-900"
        >
          {t('waitlistHeading')}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-gray-600">{t('waitlistBody')}</p>
        <div className="mt-6">
          <WaitlistLinks topic="learn-and-grow" label="Learn and Grow" />
        </div>
      </section>
    </main>
  );
}
