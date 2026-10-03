import { z } from 'zod';
import { LOCATION_TYPES, type LocationType } from './location-types';

// Tabs on the per-locality hub at `/[locale]/localities/<slug>`. Three
// fixed views — adding a fourth without product review breaks the
// snapshot test below.
export const LOCALITY_HUB_VIEWS = ['topics', 'recent', 'stakeholders'] as const;
export type LocalityHubView = (typeof LOCALITY_HUB_VIEWS)[number];
export const localityHubView = z.enum(LOCALITY_HUB_VIEWS);

export const DEFAULT_LOCALITY_HUB_VIEW: LocalityHubView = 'topics';

/**
 * ADR-001 UX layer vocabulary for the locality-hub badge + common-problems
 * catalogue — predates the LGD taxonomy (ADR 016, `LOCATION_TYPES`). Six of
 * the nine names match a `LOCATION_TYPES` key exactly; `nearby`/`region`/
 * `zone` are softer breadth aliases with no exact administrative
 * equivalent (`region` in particular has no analogue at all — in the
 * original narrow→broad ordering it sat between `area_cluster` and `city`,
 * a rung the LGD spine doesn't have).
 * @deprecated New code should read `LOCATION_TYPES` directly. This map only
 * exists so the 9 existing ADR-001 call sites keep compiling until they
 * migrate off the UX vocabulary.
 */
export const LOCALITY_LAYER_TO_LOCATION_TYPE = {
  nearby: 'neighbourhood',
  locality: 'locality',
  area_cluster: 'area_cluster',
  region: 'sub_region',
  city: 'city',
  district: 'district',
  state: 'state',
  zone: 'macro_region',
  country: 'country',
} as const satisfies Record<string, LocationType>;

/** @deprecated use `LOCATION_TYPES` (ADR 016) directly for new code. */
export const LOCALITY_LAYERS = Object.keys(LOCALITY_LAYER_TO_LOCATION_TYPE) as [
  keyof typeof LOCALITY_LAYER_TO_LOCATION_TYPE,
  ...(keyof typeof LOCALITY_LAYER_TO_LOCATION_TYPE)[],
];
export type LocalityLayer = (typeof LOCALITY_LAYERS)[number];
export const localityLayer = z.enum(LOCALITY_LAYERS);

/**
 * Breadth rank for the 9 ADR-001 layers — lower is broader, same scale as
 * `LOCATION_TYPES[...].rank`. Six values read straight from their
 * `LOCATION_TYPES` counterpart; `region` has no counterpart and is
 * interpolated between `city` (41) and `area_cluster` (50) so ±1 adjacency
 * stays monotonic.
 */
export const LOCALITY_LAYER_RANK: Record<LocalityLayer, number> = {
  nearby: LOCATION_TYPES.neighbourhood.rank,
  locality: LOCATION_TYPES.locality.rank,
  area_cluster: LOCATION_TYPES.area_cluster.rank,
  region: 45,
  city: LOCATION_TYPES.city.rank,
  district: LOCATION_TYPES.district.rank,
  state: LOCATION_TYPES.state.rank,
  zone: LOCATION_TYPES.macro_region.rank,
  country: LOCATION_TYPES.country.rank,
};

/** @deprecated read `LOCATION_TYPES[type].label` directly for new code. */
export function localityLayerLabel(layer: LocalityLayer): string {
  return LOCATION_TYPES[LOCALITY_LAYER_TO_LOCATION_TYPE[layer]].label;
}

export const localityHubQuery = z.object({
  view: localityHubView.optional(),
});
export type LocalityHubQuery = z.infer<typeof localityHubQuery>;

export function resolveLocalityHubView(view: LocalityHubView | undefined): LocalityHubView {
  return view ?? DEFAULT_LOCALITY_HUB_VIEW;
}

// Slugs use the same shape as tags — kebab-case, no whitespace.
export const localitySlug = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9-]+$/, 'Lowercase letters, digits, hyphens only');
export type LocalitySlug = z.infer<typeof localitySlug>;
