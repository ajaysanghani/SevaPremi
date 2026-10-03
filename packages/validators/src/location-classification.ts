/**
 * Location Classification v1 (P4.1.1) — "what kind of place is this," layered
 * on top of the P4.1 `layer` hierarchy ("where is this," ADR 016 /
 * `location-types.ts`). Stored at `localities.metadata.classification`
 * (jsonb, this module's `LocalityClassificationV1Schema`) plus the existing
 * `localities.archetype` text column for the one-word composite. Zero schema
 * change — see docs/foundations/location-classification.md for the storage
 * decision and promotion path.
 *
 * Field names inside `LocalityClassificationV1Schema` are snake_case
 * verbatim — this is the on-disk jsonb shape, queried directly by SQL
 * (`metadata->'classification'->'economies' ? 'tourism'`), not a
 * Drizzle-mapped column set.
 */
import { z } from 'zod';

import { LOCATION_TYPES, type LocationType } from './location-types';

export type DimensionValueDef = {
  label: string;
  /**
   * Constitutional/legal area status, not a people-attribute. Render
   * neutrally (plain badge, no filter/link) until an explicit product
   * decision — see docs/foundations/location-classification.md.
   */
  sensitive?: true;
};

// ---------------------------------------------------------------------------
// population_band
// ---------------------------------------------------------------------------
/**
 * Every boundary here sits on a `SETTLEMENT_SCALES` cut point (10k / 1 lakh /
 * 10 lakh / 1 crore), so `settlementScale()` is a pure fold with no
 * straddling band. The two sub-village bands are finer than the scale needs —
 * the rural taxonomy distinguishes a hamlet from a large village even though
 * both display as `Village`.
 */
export const POPULATION_BANDS = {
  'under-1k': { label: 'Under 1,000' },
  '1k-10k': { label: '1,000 – 10,000' },
  '10k-1l': { label: '10,000 – 1 Lakh' },
  '1l-10l': { label: '1 – 10 Lakh' },
  '10l-1cr': { label: '10 Lakh – 1 Crore' },
  '1cr-plus': { label: '1 Crore+' },
} as const satisfies Record<string, DimensionValueDef>;

export const POPULATION_BAND_VALUES = Object.keys(POPULATION_BANDS) as [
  keyof typeof POPULATION_BANDS,
  ...(keyof typeof POPULATION_BANDS)[],
];

export const populationBand = z.enum(POPULATION_BAND_VALUES);
export type PopulationBand = z.infer<typeof populationBand>;

/**
 * Forward-map for the seven pre-P4.17 bands. Rows written before the re-cut are
 * sitting in `localities.metadata` on Test and Live right now; without this the
 * strict enum below rejects them, `parseClassification` returns null, and the
 * whole classification chip strip silently vanishes from that locality hub.
 *
 * Two of the old bands straddle a new boundary and CANNOT be converted exactly:
 * `5k-20k` crosses the 10k Village/Town line and `40l-plus` crosses the 1cr
 * Large/Mega City line. Both map to the band containing their LOWER bound, so a
 * stale row under-states rather than inflates a place's size. The real fix for
 * those is a `population_estimate`, which re-derives exactly — re-running
 * pilot-geographies-v2 does that for every seeded row.
 */
const LEGACY_POPULATION_BANDS: Record<string, PopulationBand> = {
  '1k-5k': '1k-10k',
  '5k-20k': '1k-10k',
  '20k-1l': '10k-1l',
  '10l-40l': '10l-1cr',
  '40l-plus': '10l-1cr',
};

/** Accepts current bands, and silently forward-maps the retired ones. */
export const populationBandCompat = z.preprocess(
  (v) => (typeof v === 'string' && v in LEGACY_POPULATION_BANDS ? LEGACY_POPULATION_BANDS[v] : v),
  populationBand,
);

// ---------------------------------------------------------------------------
// economies (multi, ≤3, primary first)
// ---------------------------------------------------------------------------
export const ECONOMIES = {
  agriculture: { label: 'Agriculture' },
  'dairy-livestock': { label: 'Dairy & Livestock' },
  fisheries: { label: 'Fisheries' },
  'forestry-forest-produce': { label: 'Forestry & Forest Produce' },
  'mining-quarrying': { label: 'Mining & Quarrying' },
  'salt-production': { label: 'Salt Production' },
  manufacturing: { label: 'Manufacturing' },
  'handicrafts-artisan': { label: 'Handicrafts & Artisan Trade' },
  'trade-commerce': { label: 'Trade & Commerce' },
  services: { label: 'Services' },
  'it-technology': { label: 'IT & Technology' },
  tourism: { label: 'Tourism' },
  'pilgrimage-spiritual': { label: 'Pilgrimage & Spiritual Tourism' },
  education: { label: 'Education' },
  'government-administration': { label: 'Government & Administration' },
} as const satisfies Record<string, DimensionValueDef>;

export const ECONOMY_VALUES = Object.keys(ECONOMIES) as [
  keyof typeof ECONOMIES,
  ...(keyof typeof ECONOMIES)[],
];

export const economy = z.enum(ECONOMY_VALUES);
export type Economy = z.infer<typeof economy>;

// ---------------------------------------------------------------------------
// terrain (single)
// ---------------------------------------------------------------------------
export const TERRAINS = {
  'himalayan-mountain': { label: 'Himalayan / Mountain' },
  hill: { label: 'Hill' },
  plateau: { label: 'Plateau' },
  plains: { label: 'Plains' },
  coastal: { label: 'Coastal' },
  'desert-arid': { label: 'Desert / Arid' },
  'salt-marsh-rann': { label: 'Salt Marsh / Rann' },
  forest: { label: 'Forest' },
  'riverine-wetland': { label: 'Riverine / Wetland' },
  island: { label: 'Island' },
} as const satisfies Record<string, DimensionValueDef>;

export const TERRAIN_VALUES = Object.keys(TERRAINS) as [
  keyof typeof TERRAINS,
  ...(keyof typeof TERRAINS)[],
];

export const terrain = z.enum(TERRAIN_VALUES);
export type Terrain = z.infer<typeof terrain>;

// ---------------------------------------------------------------------------
// designations (multi, official statuses only — two are sensitive)
// ---------------------------------------------------------------------------
export const DESIGNATIONS = {
  'aspirational-district': { label: 'Aspirational District' },
  'smart-city': { label: 'Smart City' },
  'amrut-city': { label: 'AMRUT City' },
  'heritage-city': { label: 'Heritage City' },
  'hill-station': { label: 'Hill Station' },
  'pilgrimage-centre': { label: 'Pilgrimage Centre' },
  'tribal-scheduled-area': { label: 'Tribal Scheduled Area', sensitive: true },
  'sixth-schedule-area': { label: 'Sixth Schedule Area', sensitive: true },
  'border-area': { label: 'Border Area' },
  'eco-sensitive-zone': { label: 'Eco-Sensitive Zone' },
  cantonment: { label: 'Cantonment' },
  'intentional-community': { label: 'Intentional Community' },
} as const satisfies Record<string, DimensionValueDef>;

export const DESIGNATION_VALUES = Object.keys(DESIGNATIONS) as [
  keyof typeof DESIGNATIONS,
  ...(keyof typeof DESIGNATIONS)[],
];

export const designation = z.enum(DESIGNATION_VALUES);
export type Designation = z.infer<typeof designation>;

const DESIGNATIONS_MAP: Record<Designation, DimensionValueDef> = DESIGNATIONS;

export const SENSITIVE_DESIGNATIONS = DESIGNATION_VALUES.filter(
  (value) => DESIGNATIONS_MAP[value].sensitive === true,
);

export function isSensitiveDesignation(value: Designation): boolean {
  return DESIGNATIONS_MAP[value].sensitive === true;
}

// ---------------------------------------------------------------------------
// climate_risks (multi)
// ---------------------------------------------------------------------------
export const CLIMATE_RISKS = {
  'flood-prone': { label: 'Flood-Prone' },
  'drought-prone': { label: 'Drought-Prone' },
  'cyclone-prone': { label: 'Cyclone-Prone' },
  'landslide-prone': { label: 'Landslide-Prone' },
  'seismic-zone-4-5': { label: 'Seismic Zone IV–V' },
  'heatwave-prone': { label: 'Heatwave-Prone' },
  'water-stressed': { label: 'Water-Stressed' },
} as const satisfies Record<string, DimensionValueDef>;

export const CLIMATE_RISK_VALUES = Object.keys(CLIMATE_RISKS) as [
  keyof typeof CLIMATE_RISKS,
  ...(keyof typeof CLIMATE_RISKS)[],
];

export const climateRisk = z.enum(CLIMATE_RISK_VALUES);
export type ClimateRisk = z.infer<typeof climateRisk>;

// ---------------------------------------------------------------------------
// archetype (single; existing `localities.archetype` text column, not jsonb)
// ---------------------------------------------------------------------------
export type ArchetypeDef = { label: string; description: string };

export const ARCHETYPES = {
  'metro-megacity': {
    label: 'Metro Megacity',
    description: '40 Lakh+ national/global metro — Mumbai, Delhi scale.',
  },
  'it-education-metro': {
    label: 'IT & Education Metro',
    description: 'Tech- and education-driven metro economy — Bengaluru, Pune.',
  },
  'gateway-metro': {
    label: 'Gateway Metro',
    description: 'Regional or Northeast gateway city bridging trade and administration — Guwahati.',
  },
  'heritage-trade-city': {
    label: 'Heritage & Trade City',
    description: 'Historic trade hub with tourism and handicrafts — Jaipur.',
  },
  'temple-town': {
    label: 'Temple Town',
    description: 'Pilgrimage-driven economy centred on a temple or shrine — Tiruvannamalai.',
  },
  'hill-station-town': {
    label: 'Hill Station Town',
    description: 'Colonial-era or modern hill tourism town — Dharamshala, Shillong.',
  },
  'hill-capital-city': {
    label: 'Hill Capital City',
    description: 'State or UT capital in hill terrain, administration-led economy — Kohima.',
  },
  'adventure-tourism-village': {
    label: 'Adventure Tourism Village',
    description: 'Small hill village driven by trekking or paragliding tourism — Bir.',
  },
  'intentional-township': {
    label: 'Intentional Township',
    description: 'Planned community with a distinct social and economic model — Auroville.',
  },
  'tribal-heritage-village': {
    label: 'Tribal Heritage Village',
    description:
      'Village under Sixth Schedule or tribal governance with a strong cultural identity — Mawlynnong, Khonoma.',
  },
  'himalayan-farm-village': {
    label: 'Himalayan Farm Village',
    description: 'Subsistence hill agriculture village — Saalig, Sidhbari.',
  },
  'salt-pan-settlement': {
    label: 'Salt-Pan Settlement',
    description: 'Settlement whose economy centres on salt production — Patdi, Kharaghoda.',
  },
  'metro-suburb': {
    label: 'Metro Suburb',
    description:
      "Residential or commercial subdivision inside a metro's built-up area — Koramangala, Borivali.",
  },
  'peri-urban-town': {
    label: 'Peri-Urban Town',
    description: 'Town on the growth edge of a metro or city, transitioning from rural to urban.',
  },
  'remote-hamlet': {
    label: 'Remote Village',
    description: 'Small, sparsely connected settlement in a remote area — Billing.',
  },
} as const satisfies Record<string, ArchetypeDef>;

export const ARCHETYPE_VALUES = Object.keys(ARCHETYPES) as [
  keyof typeof ARCHETYPES,
  ...(keyof typeof ARCHETYPES)[],
];

export const archetype = z.enum(ARCHETYPE_VALUES);
export type Archetype = z.infer<typeof archetype>;

// ---------------------------------------------------------------------------
// LocalityClassificationV1 — the versioned jsonb object
// ---------------------------------------------------------------------------
export const ClassificationProvenanceEnum = z.enum(['seed', 'editorial', 'ai_suggested']);
export type ClassificationProvenance = z.infer<typeof ClassificationProvenanceEnum>;

export const LocalityClassificationV1Schema = z
  .object({
    v: z.literal(1),
    // Compat, not strict: stored rows predate the P4.17 re-cut.
    population_band: populationBandCompat.optional(),
    population_estimate: z.number().int().positive().optional(),
    population_year: z.number().int().min(1900).max(2100).optional(),
    economies: z.array(economy).max(3).optional(),
    terrain: terrain.optional(),
    designations: z.array(designation).optional(),
    climate_risks: z.array(climateRisk).optional(),
    economy_note: z.string().max(300).optional(),
    classified_by: ClassificationProvenanceEnum.default('seed'),
    classified_at: z.string().date().optional(),
  })
  .strict();

export type LocalityClassificationV1 = z.infer<typeof LocalityClassificationV1Schema>;

// ---------------------------------------------------------------------------
// Derived, never stored — pure functions over layer/band
// ---------------------------------------------------------------------------

/**
 * Half-open population bands: [0,1k) [1k,10k) [10k,1L) [1L,10L) [10L,1cr)
 * [1cr,∞). Boundary values fall into the band that *starts* at them — 1000 is
 * `1k-10k`, not `under-1k`.
 */
export function bandFromEstimate(populationEstimate: number): PopulationBand {
  if (!Number.isFinite(populationEstimate) || populationEstimate < 0) {
    throw new RangeError(
      `bandFromEstimate: expected a non-negative finite number, got ${populationEstimate}`,
    );
  }
  if (populationEstimate >= 10_000_000) return '1cr-plus';
  if (populationEstimate >= 1_000_000) return '10l-1cr';
  if (populationEstimate >= 100_000) return '1l-10l';
  if (populationEstimate >= 10_000) return '10k-1l';
  if (populationEstimate >= 1_000) return '1k-10k';
  return 'under-1k';
}

export type UrbanRuralClass = 'urban' | 'rural' | 'mixed';

const URBAN_LAYERS = new Set<LocationType>([
  'metro_city',
  'city',
  'town',
  'suburb',
  'ward',
  'locality',
]);
const RURAL_LAYERS = new Set<LocationType>(['village', 'hamlet', 'gram_panchayat']);

/**
 * `metro_city|city|town|suburb|ward|locality` → urban; `village|hamlet|
 * gram_panchayat` → rural; every other layer (admin spine, other local
 * bodies, other subdivisions) → mixed — those layers span both.
 */
export function urbanRural(layer: LocationType): UrbanRuralClass {
  if (URBAN_LAYERS.has(layer)) return 'urban';
  if (RURAL_LAYERS.has(layer)) return 'rural';
  return 'mixed';
}

/**
 * Public settlement vocabulary, largest first. Population size is the only
 * axis — a reader knows roughly how many people live around them, whereas
 * "is this a metro or a large city" is a question only an administrator can
 * answer. Blueprints, gallery facets and the in-page participation lens all
 * speak these five.
 */
export const SETTLEMENT_SCALES = [
  'Mega City',
  'Large City',
  'Small City',
  'Town',
  'Village',
] as const;
export type SettlementScale = (typeof SETTLEMENT_SCALES)[number];

/** Slug form, for URL params and `blueprint_sections.data` facet rows. */
export const SETTLEMENT_SCALE_SLUGS = {
  'Mega City': 'mega-city',
  'Large City': 'large-city',
  'Small City': 'small-city',
  Town: 'town',
  Village: 'village',
} as const satisfies Record<SettlementScale, string>;

export type SettlementScaleSlug =
  (typeof SETTLEMENT_SCALE_SLUGS)[keyof typeof SETTLEMENT_SCALE_SLUGS];

export const SETTLEMENT_SCALE_SLUG_VALUES = Object.values(SETTLEMENT_SCALE_SLUGS) as [
  SettlementScaleSlug,
  ...SettlementScaleSlug[],
];

export const settlementScaleSlug = z.enum(SETTLEMENT_SCALE_SLUG_VALUES);

/**
 * Indian figures first — this is who reads the site — with the international
 * equivalent alongside, because the founder brief and every funder deck use
 * millions.
 */
export const SETTLEMENT_SCALE_RANGES = {
  'Mega City': '1 crore+ (10 million+)',
  'Large City': '10 lakh – 1 crore (1–10 million)',
  'Small City': '1 lakh – 10 lakh (100,000 – 1 million)',
  Town: '10,000 – 1 lakh',
  Village: 'under 10,000',
} as const satisfies Record<SettlementScale, string>;

/** Band → scale. A pure fold: every band boundary is a scale boundary. */
const SCALE_BY_BAND: Record<PopulationBand, SettlementScale> = {
  'under-1k': 'Village',
  '1k-10k': 'Village',
  '10k-1l': 'Town',
  '1l-10l': 'Small City',
  '10l-1cr': 'Large City',
  '1cr-plus': 'Mega City',
};

/**
 * Derived from `population_band`, never stored. `band` may be omitted for
 * rows classified without a population figure (e.g. light-classified
 * subdivisions), in which case the layer alone decides — the only case where
 * `layer` is consulted at all.
 */
export function settlementScale(layer: LocationType, band?: PopulationBand): SettlementScale {
  // A caller may hand us a raw stored value that never went through
  // `populationBandCompat` (location-tier-showcase reads metadata directly).
  // An unrecognised band must fall through to the layer, never return
  // undefined — that rendered as a blank label on the homepage tier cards.
  if (band) {
    const mapped = SCALE_BY_BAND[band] ?? SCALE_BY_BAND[LEGACY_POPULATION_BANDS[band] ?? band];
    if (mapped) return mapped;
  }

  switch (layer) {
    case 'metro_city':
      return 'Large City';
    case 'city':
      return 'Small City';
    case 'town':
      return 'Town';
    case 'village':
    case 'hamlet':
      return 'Village';
    default:
      return urbanRural(layer) === 'rural' ? 'Village' : 'Town';
  }
}

/**
 * One entry in a locality's self-first ancestor chain (self, parent,
 * grandparent, … root — the same order as `localities.path` reversed).
 * Pure path-walk contract: callers fetch the chain from the DB; this module
 * does no I/O of its own.
 */
export type ClassificationChainEntry = {
  localityId: string;
  classification: LocalityClassificationV1 | null | undefined;
};

export type ClassificationForResult = {
  localityId: string;
  classification: LocalityClassificationV1;
};

/**
 * `subdivision`-class nodes are often light-classified (band and/or
 * archetype only) or unclassified entirely — this walks self → root and
 * returns the nearest ancestor (inclusive of self) that carries a
 * classification. Returns `null` if nothing in the chain is classified.
 */
export function classificationFor(
  chain: ClassificationChainEntry[],
): ClassificationForResult | null {
  for (const entry of chain) {
    if (entry.classification) {
      return { localityId: entry.localityId, classification: entry.classification };
    }
  }
  return null;
}

// Re-exported for call sites that only need the label lookup without pulling
// in the whole `LOCATION_TYPES` map.
export function locationTypeLabel(layer: LocationType): string {
  return LOCATION_TYPES[layer].label;
}
