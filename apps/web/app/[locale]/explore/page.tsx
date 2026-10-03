import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { canonicalUrl } from '@/lib/seo/canonical';
import { pageMetadata } from '@/lib/seo/page';
import { FeatureMandala } from '../_components/FeatureMandala';
import { ModuleGuide, EXPLORE_GROUPS } from './_components/ModuleGuide';

// The whole-platform map serves every persona (hard rule 11) — it's the
// "show me everything" surface a first-time visitor lands on.
export const personas = PERSONA_KEYS;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata({
    locale,
    path: '/explore',
    title: 'Explore SevaPremi — every module in one map',
    description:
      'The whole SevaPremi platform as one two-layer mandala — SevaPremi Members, Problem Directory, Solution Blueprints, Action Circles, CoCreation Hubs, SevaSaathi Fellowship, Sneh Milan, Samaj Vikas and more — with a full module guide and all seventeen stakeholder types.',
    ogDescription:
      'Sixteen petals in two layers, twenty modules, one shared loop — from a local problem to a proven, replicable solution.',
  });
}

export default async function ExplorePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Machine-readable twin of the guide, derived from the same group data the
  // page renders — the two can never desync (hard rule 4). Modules that are
  // still coming soon are left out; they are not indexable pages.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'SevaPremi modules',
    itemListElement: EXPLORE_GROUPS.flatMap((g) => g.modules)
      .filter((m) => !m.href.startsWith('/coming-soon/'))
      .map((m, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: m.name,
        url: canonicalUrl(locale, m.href),
      })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <FeatureMandala locale={locale} headingLevel="h1" />
      <ModuleGuide />
    </>
  );
}
