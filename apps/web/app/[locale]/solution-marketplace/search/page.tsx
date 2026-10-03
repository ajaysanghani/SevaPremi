import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Search as SearchIcon } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { routing } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { buildOg } from '@/lib/seo/og';
import { track } from '@sevapremi/analytics';
import { BlueprintCard, type BlueprintCardData } from '@/components/blueprint-card';
import { FacetCard } from '@/components/facet-card';
import {
  facetCardFromRow,
  escapeLike,
  type FacetProfileRow,
} from '@/lib/marketplace/facet-display';
import { MarketplaceSearchBox } from '../_components/MarketplaceSearchBox';
import type { PersonaKey } from '@sevapremi/validators';

function localisedPath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

export const personas: PersonaKey[] = ['sevapremi', 'leader', 'expert', 'innovator', 'influencer'];

type SearchParams = { q?: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const og = buildOg({
    type: 'page',
    title: 'Search the Solution Marketplace',
    description: 'Search across blueprints, experts, innovators and collections.',
    locale,
    path: '/solution-marketplace/search',
  });
  // Search-result permutations stay out of the index.
  return {
    title: og.title,
    description: og.description,
    robots: { index: false, follow: true },
    alternates: { canonical: localisedPath(locale, '/solution-marketplace/search') },
  };
}

type CardRow = {
  content_id: string;
  slug: string;
  title: string | null;
  tagline: string | null;
  author_username: string | null;
  is_verified: boolean | null;
  action_circle_count: number | null;
  adopted_count: number | null;
  pricing_mode: string | null;
  price_paise: number | null;
};

export default async function MarketplaceSearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { q: rawQ } = await searchParams;
  const q = (rawQ ?? '').trim().slice(0, 100);
  const hasQuery = q.length >= 2;

  const supabase = await createClient();

  let blueprints: BlueprintCardData[] = [];
  let experts: ReturnType<typeof facetCardFromRow>[] = [];
  let innovators: ReturnType<typeof facetCardFromRow>[] = [];
  let collections: Array<{ slug: string; title: string; description_md: string | null }> = [];

  if (hasQuery) {
    const ql = q.toLowerCase();
    const escaped = escapeLike(q);
    // Pragmatic ilike search (Postgres FTS across all four entities is forward work).
    // All sources are anon-readable; listed facets are filtered in JS so we can match
    // headline, display name, username and sectors/domains in one pass.
    const [bpRes, facetRes, collRes] = await Promise.all([
      supabase
        .from('blueprint_card_view')
        .select(
          'content_id, slug, title, tagline, author_username, is_verified, action_circle_count, adopted_count, pricing_mode, price_paise',
        )
        .eq('workflow_state', 'active')
        .ilike('title', `%${escaped}%`)
        .limit(12),
      supabase
        .from('profile_facets')
        .select(
          'profile_id, facet_kind, headline, summary_md, tags, data, featured, profiles!inner(username, display_name, avatar_url)',
        )
        .eq('status', 'listed')
        .in('facet_kind', ['expert', 'innovator'])
        .limit(100),
      supabase
        .from('blueprint_collections')
        .select('slug, title, description_md')
        .eq('status', 'active')
        .ilike('title', `%${escaped}%`)
        .limit(12),
    ]);

    blueprints = ((bpRes.data ?? []) as CardRow[]).map((r) => ({
      slug: r.slug,
      title: r.title ?? r.slug,
      tagline: r.tagline,
      authorUsername: r.author_username,
      isVerified: Boolean(r.is_verified),
      actionCircleCount: r.action_circle_count ?? 0,
      adoptedCount: r.adopted_count ?? 0,
      pricingMode: (r.pricing_mode as BlueprintCardData['pricingMode']) ?? null,
      pricePaise: r.price_paise,
    }));

    const facetRows = (facetRes.data ?? []) as unknown as Array<
      FacetProfileRow & { facet_kind: string }
    >;
    const matches = facetRows.filter((row) => {
      const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      const venture = (row.data?.venture_name as string | null) ?? '';
      const hay = [
        row.headline,
        prof?.display_name,
        prof?.username,
        venture,
        (row.tags ?? []).join(' '),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(ql);
    });
    experts = matches
      .filter((r) => r.facet_kind === 'expert')
      .map(facetCardFromRow)
      .filter(Boolean)
      .slice(0, 12);
    innovators = matches
      .filter((r) => r.facet_kind === 'innovator')
      .map(facetCardFromRow)
      .filter(Boolean)
      .slice(0, 12);

    collections = (collRes.data ?? []) as Array<{
      slug: string;
      title: string;
      description_md: string | null;
    }>;

    const resultCount = blueprints.length + experts.length + innovators.length + collections.length;
    void track({
      event: 'marketplace_search',
      locale,
      entity_type: 'page',
      entity_id: 'solution-marketplace-search',
      stage: 'solution_marketplace',
      viewer_personas: [],
      query_length: q.length,
      result_count: resultCount,
    });
  }

  const totalResults = blueprints.length + experts.length + innovators.length + collections.length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="max-w-2xl">
        <h1 className="text-sevapremi-ink text-2xl font-semibold tracking-tight sm:text-3xl">
          Search the marketplace
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Blueprints, experts, innovators and collections — all in one place.
        </p>
        <div className="mt-4">
          <MarketplaceSearchBox locale={locale} initialQuery={q} />
        </div>
      </header>

      {!hasQuery ? (
        <p className="mt-10 text-sm text-gray-500">Type at least two characters to search.</p>
      ) : totalResults === 0 ? (
        <div className="mt-10 flex min-h-[24vh] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50/60 p-8 text-center">
          <SearchIcon className="h-6 w-6 text-gray-400" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium text-gray-700">No results for “{q}”.</p>
          <p className="mt-1 max-w-md text-sm text-gray-500">
            Try a different term, or browse the full directories.
          </p>
        </div>
      ) : (
        <div className="mt-10 space-y-12">
          {blueprints.length > 0 && (
            <SearchGroup title="Blueprints" href="/solution-blueprints">
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
                {blueprints.map((card) => (
                  <li key={card.slug}>
                    <BlueprintCard card={card} />
                  </li>
                ))}
              </ul>
            </SearchGroup>
          )}
          {experts.length > 0 && (
            <SearchGroup title="Experts" href="/solution-experts">
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
                {experts.map(
                  (card) =>
                    card && (
                      <li key={card.username}>
                        <FacetCard card={card} kind="expert" />
                      </li>
                    ),
                )}
              </ul>
            </SearchGroup>
          )}
          {innovators.length > 0 && (
            <SearchGroup title="Innovators" href="/solution-innovators">
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
                {innovators.map(
                  (card) =>
                    card && (
                      <li key={card.username}>
                        <FacetCard card={card} kind="innovator" />
                      </li>
                    ),
                )}
              </ul>
            </SearchGroup>
          )}
          {collections.length > 0 && (
            <SearchGroup title="Collections" href="/solution-marketplace/collections">
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
                {collections.map((c) => (
                  <li key={c.slug}>
                    <Link
                      href={`/solution-marketplace/collections/${c.slug}` as never}
                      className="block h-full rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-[rgb(var(--brand-300))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
                    >
                      <h3 className="text-sevapremi-ink text-base font-semibold">{c.title}</h3>
                      {c.description_md && (
                        <p className="mt-1 line-clamp-2 text-sm text-gray-600">
                          {c.description_md}
                        </p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </SearchGroup>
          )}
        </div>
      )}
    </div>
  );
}

function SearchGroup({
  title,
  href,
  children,
}: {
  title: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={`group-${title}`}>
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 id={`group-${title}`} className="text-sevapremi-ink text-lg font-semibold">
          {title}
        </h2>
        <Link
          href={href as never}
          className="text-sm font-medium text-[rgb(var(--brand-600))] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Browse all
        </Link>
      </div>
      {children}
    </section>
  );
}
