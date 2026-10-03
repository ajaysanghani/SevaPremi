import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { getExploreExamples } from '@/lib/explore-examples';
import { FeatureMandala } from '../_components/FeatureMandala';
import { ModuleGuide, EXPLORE_GROUPS } from './_components/ModuleGuide';

// Presentational map over already-live routes + six limit-1 example lookups.
// Long ISR cadence keeps it static + Lighthouse-cheap.
export const revalidate = 1800;

// The whole-platform map serves every persona (hard rule 11) — it's the
// "show me everything" surface a first-time visitor lands on.
export const personas = PERSONA_KEYS;

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const canonical = locale === 'en' ? '/explore' : `/${locale}/explore`;

  return {
    title: 'Explore SevaPremi — every module in one map',
    description:
      'The whole SevaPremi platform as one two-layer mandala — SevaPremi Members, Problem Directory, Solution Blueprints, Action Circles, CoCreation Hubs, SevaSaathi Fellowship, Sneh Milan, Samaj Vikas and more — with a full module guide, all seventeen stakeholder types and real example pages.',
    alternates: {
      canonical,
      languages: {
        'en-IN': '/explore',
        'x-default': '/explore',
      },
    },
    openGraph: {
      title: 'Explore SevaPremi — every module in one map',
      description:
        'Sixteen petals in two layers, twenty modules, one shared loop — from a local problem to a proven, replicable solution.',
      url: canonical,
      type: 'website',
    },
  };
}

export default async function ExplorePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const examples = await getExploreExamples(locale);

  const prefix = locale === 'en' ? '' : `/${locale}`;
  // Machine-readable twin of the guide, derived from the same group data the
  // page renders — the two can never desync (hard rule 4).
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'SevaPremi modules',
    itemListElement: EXPLORE_GROUPS.flatMap((g) => g.modules).map((m, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: m.name,
      url: `${APP_URL}${prefix}${m.href}`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <FeatureMandala locale={locale} headingLevel="h1" />
      <ModuleGuide examples={examples} />
    </>
  );
}
