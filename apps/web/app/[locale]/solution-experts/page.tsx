import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { routing } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { buildOg } from '@/lib/seo/og';
import { SectionCrossLinks } from '@/components/section-cross-links';
import { FacetCard } from '@/components/facet-card';
import { facetCardFromRow, type FacetProfileRow } from '@/lib/marketplace/facet-display';
import type { PersonaKey } from '@sevapremi/validators';
import { DirectoryViewedTracker } from '@/components/directory-viewed-tracker';

function localisedPath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

// The experts directory serves leaders looking for a verifier, experts building a
// public profile, and influencers amplifying credible voices.
export const personas: PersonaKey[] = ['sevapremi', 'leader', 'expert', 'influencer'];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const og = buildOg({
    type: 'page',
    title: 'Solution Experts',
    description:
      'Verified experts who review Solution Blueprints and guide Action Circles — find a domain specialist to vet your plan or advise your mission.',
    locale,
    path: '/solution-experts',
  });
  return {
    title: og.title,
    description: og.description,
    alternates: {
      canonical: localisedPath(locale, '/solution-experts'),
      languages: { 'en-IN': localisedPath('en', '/solution-experts') },
    },
    openGraph: { title: og.title, description: og.description, url: og.url, type: 'website' },
  };
}

export default async function SolutionExpertsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();

  // RLS exposes profile_facets rows to anon only when status='listed'; profiles is
  // publicly readable. Never select created_by (can be an editorial uuid).
  const { data: rows } = await supabase
    .from('profile_facets')
    .select(
      'profile_id, headline, summary_md, tags, data, featured, profiles!inner(username, display_name, avatar_url)',
    )
    .eq('facet_kind', 'expert')
    .eq('status', 'listed')
    .order('featured', { ascending: false })
    .order('sort_position', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(120);

  const experts = ((rows ?? []) as unknown as FacetProfileRow[])
    .map(facetCardFromRow)
    .filter((c): c is NonNullable<typeof c> => c !== null);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Solution Experts · SevaPremi',
    description:
      'Verified experts who review Solution Blueprints and guide Action Circles in their domain.',
    url: `${BASE_URL}${localisedPath(locale, '/solution-experts')}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: experts.length,
      itemListElement: experts.slice(0, 10).map((e, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: e.displayName,
        url: `${BASE_URL}${localisedPath(locale, `/solution-experts/${e.username}`)}`,
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <DirectoryViewedTracker locale={locale} kind="expert" resultCount={experts.length} />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <header className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Solution Experts
          </p>
          <h1 className="text-sevapremi-ink mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            The people who vouch for what works.
          </h1>
          <p className="mt-3 text-base text-gray-600">
            Verified domain experts review Solution Blueprints and guide Action Circles. Find a
            specialist to vet your plan — or list yourself and lend your expertise.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
            >
              Become an expert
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

        <section aria-labelledby="experts-list" className="mt-10">
          <h2 id="experts-list" className="sr-only">
            Experts
          </h2>
          {experts.length === 0 ? (
            <div className="flex min-h-[30vh] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50/60 p-8 text-center">
              <p className="mb-1 text-sm font-medium text-gray-700">No experts listed yet.</p>
              <p className="mb-5 max-w-md text-sm text-gray-500">
                Are you a verified professional? List your expertise so leaders can invite you to
                vet blueprints and advise missions in your domain.
              </p>
              <Link
                href="/dashboard"
                className="inline-flex min-h-[44px] items-center rounded-md bg-[rgb(var(--brand-600))] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))]"
              >
                List your expertise
              </Link>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
              {experts.map((card) => (
                <li key={card.username}>
                  <FacetCard card={card} kind="expert" />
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
