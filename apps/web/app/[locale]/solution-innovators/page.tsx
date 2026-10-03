import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ArrowRight, Lightbulb } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { routing } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { buildOg } from '@/lib/seo/og';
import { SectionCrossLinks } from '@/components/section-cross-links';
import { FacetCard } from '@/components/facet-card';
import { DirectoryViewedTracker } from '@/components/directory-viewed-tracker';
import { facetCardFromRow, type FacetProfileRow } from '@/lib/marketplace/facet-display';
import type { PersonaKey } from '@sevapremi/validators';

function localisedPath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

// The innovators directory serves leaders sourcing technology, innovators building
// a public profile, and donors scouting ventures to back.
export const personas: PersonaKey[] = ['sevapremi', 'leader', 'innovator', 'donor'];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const og = buildOg({
    type: 'page',
    title: 'Solution Innovators',
    description:
      'The ventures and technologies behind Solution Blueprints — discover innovators powering civic solutions, and the blueprints they enable.',
    locale,
    path: '/solution-innovators',
  });
  return {
    title: og.title,
    description: og.description,
    alternates: {
      canonical: localisedPath(locale, '/solution-innovators'),
      languages: { 'en-IN': localisedPath('en', '/solution-innovators') },
    },
    openGraph: { title: og.title, description: og.description, url: og.url, type: 'website' },
  };
}

export default async function SolutionInnovatorsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();

  // RLS exposes profile_facets to anon only when status='listed'. Never select
  // created_by (can be an editorial uuid).
  const { data: rows } = await supabase
    .from('profile_facets')
    .select(
      'profile_id, headline, summary_md, tags, data, featured, profiles!inner(username, display_name, avatar_url)',
    )
    .eq('facet_kind', 'innovator')
    .eq('status', 'listed')
    .order('featured', { ascending: false })
    .order('sort_position', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(120);

  const innovators = ((rows ?? []) as unknown as FacetProfileRow[])
    .map(facetCardFromRow)
    .filter((c): c is NonNullable<typeof c> => c !== null);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Solution Innovators · SevaPremi',
    description: 'Ventures and technologies powering Solution Blueprints for civic problems.',
    url: `${BASE_URL}${localisedPath(locale, '/solution-innovators')}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: innovators.length,
      itemListElement: innovators.slice(0, 10).map((e, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: e.displayName,
        url: `${BASE_URL}${localisedPath(locale, `/solution-innovators/${e.username}`)}`,
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <DirectoryViewedTracker locale={locale} kind="innovator" resultCount={innovators.length} />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <header className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-600">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            Solution Innovators
          </p>
          <h1 className="text-sevapremi-ink mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            The technology behind what works.
          </h1>
          <p className="mt-3 text-base text-gray-600">
            Innovators build the products and platforms that power Solution Blueprints. Find a
            venture to deploy in your locality — or showcase your own.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
            >
              Showcase your innovation
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/solution-blueprints"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
            >
              Browse blueprints
            </Link>
          </div>
        </header>

        <section aria-labelledby="innovators-list" className="mt-10">
          <h2 id="innovators-list" className="sr-only">
            Innovators
          </h2>
          {innovators.length === 0 ? (
            <div className="flex min-h-[30vh] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50/60 p-8 text-center">
              <p className="mb-1 text-sm font-medium text-gray-700">No innovators listed yet.</p>
              <p className="mb-5 max-w-md text-sm text-gray-500">
                Building technology for civic problems? Showcase your venture so leaders can deploy
                it through an Action Circle.
              </p>
              <Link
                href="/dashboard"
                className="inline-flex min-h-[44px] items-center rounded-md bg-[rgb(var(--brand-600))] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))]"
              >
                Showcase your innovation
              </Link>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
              {innovators.map((card) => (
                <li key={card.username}>
                  <FacetCard card={card} kind="innovator" />
                </li>
              ))}
            </ul>
          )}
        </section>

        <SectionCrossLinks current="template" />
      </div>
    </>
  );
}
