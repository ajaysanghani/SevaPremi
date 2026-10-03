// Pure, URL-driven facet/sort state for the /solution-blueprints gallery (P3.13
// Slice 1). Kept dependency-free so the parsing + FilterRail wiring is unit-testable
// without a DB or a render. The gallery reads blueprint_card_view (already scoped to
// workflow_state='active' + content RLS), then applies these facets to the query.
//
// Deferred facets (need extra joins / geo; tracked in the P3.13 plan): category,
// locality/scope, mission, and the "near-me" sort.
//
// P4.17 adds `age` and `place`, resolved through blueprint_facet_view. Be
// honest about what they do: a blueprint that serves every age matches every
// age value, so on their own these narrow little. Their real job is carrying
// the reader's selection THROUGH to the blueprint page, where the in-page lens
// filters individual rows — which is where the value actually is.

import {
  ageBand,
  settlementFacet,
  type AgeBand,
  type SettlementFacet,
} from '@sevapremi/validators';

export type BlueprintSort = 'popular' | 'new';
export type BlueprintPrice = 'free' | 'paid';

export type GalleryFilters = {
  sort: BlueprintSort;
  price?: BlueprintPrice;
  verified: boolean;
  hasCircles: boolean;
  problem?: string;
  age?: AgeBand;
  place?: SettlementFacet;
};

type RawParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/** Normalise raw searchParams into a validated filter state (invalid values are dropped). */
export function parseGalleryFilters(sp: RawParams): GalleryFilters {
  const sortRaw = first(sp.sort);
  const priceRaw = first(sp.price);
  const age = ageBand.safeParse(first(sp.age));
  const place = settlementFacet.safeParse(first(sp.place));
  return {
    sort: sortRaw === 'new' ? 'new' : 'popular',
    price: priceRaw === 'free' ? 'free' : priceRaw === 'paid' ? 'paid' : undefined,
    verified: first(sp.verified) === 'verified',
    hasCircles: first(sp.circles) === 'with-circles',
    problem: first(sp.problem) || undefined,
    age: age.success ? age.data : undefined,
    place: place.success ? place.data : undefined,
  };
}

/**
 * The `?age=…&place=…` a blueprint link should carry so the gallery selection
 * arrives pre-applied on the detail page's in-page lens.
 */
export function lensQuery(f: GalleryFilters): string {
  const params = new URLSearchParams();
  if (f.age) params.set('age', f.age);
  if (f.place) params.set('place', f.place);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

/** Query params to carry across every FilterRail link so facets compose. */
export function galleryPreserveParams(f: GalleryFilters): Record<string, string | undefined> {
  return {
    sort: f.sort,
    price: f.price,
    verified: f.verified ? 'verified' : undefined,
    circles: f.hasCircles ? 'with-circles' : undefined,
    problem: f.problem,
    age: f.age,
    place: f.place,
  };
}

/** True when any discovery facet (not sort, not the problem funnel) is active. */
export function hasActiveFacets(f: GalleryFilters): boolean {
  return Boolean(f.price) || f.verified || f.hasCircles || Boolean(f.age) || Boolean(f.place);
}
