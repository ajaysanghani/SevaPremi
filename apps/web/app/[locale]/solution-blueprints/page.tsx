import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Lightbulb, ArrowLeft, Plus } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { routing } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { buildOg } from '@/lib/seo/og';
import {
  AGE_BANDS,
  AGE_BAND_VALUES,
  SETTLEMENT_FACET_LABELS,
  type PersonaKey,
  type SettlementFacet,
} from '@sevapremi/validators';
import { FilterRail, type FilterGroup } from '@/components/filter-rail';
import { BlueprintCard, type BlueprintCardData } from '@/components/blueprint-card';
import { SectionCrossLinks } from '@/components/section-cross-links';
import { getProblemRefBySlug } from '@/lib/problems/get-problem-ref';
import {
  parseGalleryFilters,
  galleryPreserveParams,
  hasActiveFacets,
  lensQuery,
} from '@/lib/blueprints/gallery-filters';
import { GalleryViewedTracker } from './_components/GalleryViewedTracker';

function localisedPath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

export const personas: PersonaKey[] = ['sevapremi', 'leader', 'expert', 'influencer'];

type SearchParams = Record<string, string | string[] | undefined>;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const { locale } = await params;
  const sp = await searchParams;
  const filters = parseGalleryFilters(sp);
  const og = buildOg({
    type: 'page',
    title: 'Solution Blueprints',
    description:
      'Verified, reusable methodologies for civic problems — authored by experts and editorially reviewed, ready to apply through an Action Circle in your locality.',
    locale,
    path: '/solution-blueprints',
  });
  // A facet/funnel lens is a filtered view of the same universal directory; keep
  // permutations out of the index and point canonical at the unfiltered gallery.
  const filtered =
    hasActiveFacets(filters) || Boolean(filters.problem) || filters.sort !== 'popular';
  return {
    title: og.title,
    description: og.description,
    robots: filtered ? { index: false, follow: true } : undefined,
    alternates: {
      canonical: localisedPath(locale, '/solution-blueprints'),
      languages: { 'en-IN': localisedPath('en', '/solution-blueprints') },
    },
    openGraph: { title: og.title, description: og.description, url: og.url, type: 'website' },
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

const NONE_UUID = '00000000-0000-0000-0000-000000000000';

export default async function SolutionBlueprintsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const sp = await searchParams;
  const filters = parseGalleryFilters(sp);
  const supabase = await createClient();

  // Funnel scope: arriving from a problem (?problem=<slug>) restricts the gallery
  // to blueprints inspired by that problem. blueprint_card_view doesn't carry the
  // inspiration link, so resolve the content ids via the detail table first.
  const problemRef = filters.problem ? await getProblemRefBySlug(filters.problem, locale) : null;
  let inspiredIds: string[] | null = null;
  if (problemRef) {
    const { data: insp } = await supabase
      .from('solution_blueprint_details')
      .select('content_id')
      .eq('inspired_by_content_id', problemRef.id);
    inspiredIds = (insp ?? []).map((r) => (r as { content_id: string }).content_id);
  }

  // P4.17 participation facets. blueprint_card_view has no idea what
  // `blueprint_sections.data` contains, so resolve matching content ids through
  // blueprint_facet_view first — same shape as the problem funnel above.
  // Both this list and `inspiredIds` become `content_id=in.(…)` params on the
  // same PostgREST GET, so the URL grows with the catalogue. The cap keeps that
  // bounded; it is generous against the gallery's own limit of 120 and is
  // logged rather than silently truncating.
  const FACET_ID_CAP = 500;
  let facetIds: string[] | null = null;
  if (filters.age || filters.place) {
    let fq = supabase.from('blueprint_facet_view').select('blueprint_content_id');
    if (filters.age) fq = fq.eq('age_band', filters.age);
    if (filters.place) fq = fq.eq('settlement_scale', filters.place);
    const { data: fr } = await fq.limit(FACET_ID_CAP * 5);
    const ids = [
      ...new Set(
        (fr ?? []).map((r) => (r as { blueprint_content_id: string }).blueprint_content_id),
      ),
    ];
    if (ids.length > FACET_ID_CAP) {
      console.warn(
        `[gallery] facet filter matched ${ids.length} blueprints, capped at ${FACET_ID_CAP}`,
      );
    }
    facetIds = ids.slice(0, FACET_ID_CAP);
  }

  let cards: BlueprintCardData[] = [];
  // When a funnel or facet resolves to zero blueprints, skip the query entirely.
  const facetEmpty = facetIds !== null && facetIds.length === 0;
  if (!facetEmpty && (!problemRef || (inspiredIds && inspiredIds.length > 0))) {
    let q = supabase
      .from('blueprint_card_view')
      .select(
        'content_id, slug, title, tagline, author_username, is_verified, action_circle_count, adopted_count, pricing_mode, price_paise',
      );

    if (inspiredIds) q = q.in('content_id', inspiredIds.length ? inspiredIds : [NONE_UUID]);
    if (facetIds) q = q.in('content_id', facetIds.length ? facetIds : [NONE_UUID]);
    if (filters.price === 'free') q = q.or('pricing_mode.is.null,pricing_mode.eq.free');
    if (filters.price === 'paid') q = q.in('pricing_mode', ['fixed', 'pwyw']);
    if (filters.verified) q = q.eq('is_verified', true);
    if (filters.hasCircles) q = q.gt('action_circle_count', 0);

    if (filters.sort === 'new') {
      q = q.order('created_at', { ascending: false });
    } else {
      q = q
        .order('action_circle_count', { ascending: false })
        .order('adopted_count', { ascending: false })
        .order('created_at', { ascending: false });
    }

    const { data: rows } = await q.limit(120);
    cards = ((rows ?? []) as CardRow[]).map((r) => ({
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
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const preserve = galleryPreserveParams(filters);
  const groups: FilterGroup[] = [
    {
      id: 'sort',
      label: 'Sort',
      mode: 'single',
      queryKey: 'sort',
      showAll: false,
      active: filters.sort,
      options: [
        { slug: 'popular', label: 'Most applied' },
        { slug: 'new', label: 'Newest' },
      ],
    },
    {
      id: 'price',
      label: 'Price',
      mode: 'single',
      queryKey: 'price',
      allLabel: 'Any price',
      active: filters.price,
      options: [
        { slug: 'free', label: 'Free' },
        { slug: 'paid', label: 'Paid' },
      ],
    },
    {
      id: 'verified',
      label: 'Trust',
      mode: 'single',
      queryKey: 'verified',
      allLabel: 'All',
      active: filters.verified ? 'verified' : undefined,
      options: [{ slug: 'verified', label: 'Verified only', tint: 'bg-emerald-500' }],
    },
    {
      id: 'circles',
      label: 'Adoption',
      mode: 'single',
      queryKey: 'circles',
      allLabel: 'All',
      active: filters.hasCircles ? 'with-circles' : undefined,
      options: [{ slug: 'with-circles', label: 'Has active circles' }],
    },
    // P4.17. These narrow less than they look like they do — a blueprint that
    // serves every age matches every value — but the selection travels with the
    // reader onto the blueprint page, where the in-page lens filters rows.
    {
      id: 'age',
      label: 'I am a',
      mode: 'single',
      queryKey: 'age',
      allLabel: 'Any age',
      active: filters.age,
      options: AGE_BAND_VALUES.map((band) => ({
        slug: band,
        label: `${AGE_BANDS[band].label} (${AGE_BANDS[band].range})`,
      })),
    },
    {
      id: 'place',
      label: 'in a',
      mode: 'single',
      queryKey: 'place',
      allLabel: 'Any place',
      active: filters.place,
      options: (Object.keys(SETTLEMENT_FACET_LABELS) as SettlementFacet[]).map((slug) => ({
        slug,
        label: SETTLEMENT_FACET_LABELS[slug],
      })),
    },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Solution Blueprints · SevaPremi',
    description:
      'Verified, reusable methodologies for civic problems, ready to apply through an Action Circle.',
    url: `https://sevapremi.com${localisedPath(locale, '/solution-blueprints')}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <GalleryViewedTracker
        locale={locale}
        sort={filters.sort}
        price={filters.price}
        verified={filters.verified}
        hasCircles={filters.hasCircles}
        resultCount={cards.length}
      />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-sevapremi-ink mb-1 text-2xl font-semibold">Solution Blueprints</h1>
            <p className="text-sm text-gray-500">
              Verified, reusable methodologies any locality can adopt.
            </p>
          </div>
          {user && (
            <Link
              href="/solution-blueprints/new"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
            >
              <Plus size={15} aria-hidden="true" />
              Author a blueprint
            </Link>
          )}
        </div>

        {problemRef && (
          <div className="mb-6 rounded-xl border border-gray-200 bg-gray-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
              Solution blueprints for this problem
            </p>
            <h2 className="mt-1 text-base font-semibold text-gray-900">{problemRef.title}</h2>
            <p className="mt-1 text-sm text-gray-500">
              Solution Blueprints are universal — adapt a proven approach, or propose a new one for
              everyone facing this problem.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href={`/solution-blueprints/new?from_problem=${problemRef.id}`}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-indigo-900 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
              >
                <Lightbulb size={15} aria-hidden="true" />
                Propose a solution blueprint
              </Link>
              <Link
                href={`/problems/${problemRef.slug}`}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
              >
                <ArrowLeft size={15} aria-hidden="true" />
                Back to problem
              </Link>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-6 lg:flex-row">
          <FilterRail
            basePath="/solution-blueprints"
            preserveParams={preserve}
            ariaLabel="Filter Solution Blueprints"
            heading="Filters"
            mobileSummary="Filters"
            groups={groups}
          />

          <main className="min-w-0 flex-1">
            {cards.length === 0 ? (
              <div className="flex min-h-[30vh] flex-col items-center justify-center py-16 text-center">
                <p className="mb-2 text-sm font-medium text-gray-700">
                  {hasActiveFacets(filters) || problemRef
                    ? 'No blueprints match these filters yet.'
                    : 'No blueprints published yet.'}
                </p>
                <p className="mb-6 max-w-md text-sm text-gray-500">
                  Solution Blueprints are how a proven approach becomes reusable. Adapt an
                  inspiration into one, or author the first for this need — experts verify it before
                  it goes live.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <Link
                    href="/inspiration"
                    className="inline-flex min-h-[44px] items-center rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Browse inspirations
                  </Link>
                  <Link
                    href="/solution-blueprints/new"
                    className="inline-flex min-h-[44px] items-center rounded-md bg-[rgb(var(--brand-600))] px-4 py-2 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))]"
                  >
                    Author a blueprint
                  </Link>
                </div>
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" role="list">
                {cards.map((card) => (
                  <li key={card.slug}>
                    <BlueprintCard card={card} lensQuery={lensQuery(filters)} />
                  </li>
                ))}
              </ul>
            )}
          </main>
        </div>

        <SectionCrossLinks current="template" />
      </div>
    </>
  );
}
