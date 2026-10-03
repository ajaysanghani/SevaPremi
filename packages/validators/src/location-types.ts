/**
 * Location Hierarchy v2 (ADR 016) — canonical `localities.layer` taxonomy.
 * Single source of truth for the 23-value/4-class LGD-aligned taxonomy.
 * `v2/c3-location.ts` LocalityLayerEnum re-exports from here.
 */
import { z } from 'zod';

export type LocationClass = 'administrative' | 'local_body' | 'settlement' | 'subdivision';

export interface LocationTypeDef {
  class: LocationClass;
  rank: number;
  label: string;
  /** Hidden from new-entry pickers; existing rows stay valid and render. */
  legacy?: true;
}

export const LOCATION_TYPES = {
  // class: administrative (LGD spine)
  country: { class: 'administrative', rank: 0, label: 'Country' },
  macro_region: { class: 'administrative', rank: 5, label: 'Zone', legacy: true },
  state: { class: 'administrative', rank: 10, label: 'State' },
  union_territory: { class: 'administrative', rank: 10, label: 'Union Territory' },
  division: { class: 'administrative', rank: 15, label: 'Division' },
  sub_region: { class: 'administrative', rank: 15, label: 'Sub-region', legacy: true },
  district: { class: 'administrative', rank: 20, label: 'District' },
  subdistrict: { class: 'administrative', rank: 25, label: 'Taluka / Tehsil' },
  block: { class: 'administrative', rank: 27, label: 'Block' },
  // class: local_body (governance)
  municipal_corporation: { class: 'local_body', rank: 30, label: 'Municipal Corporation' },
  municipality: { class: 'local_body', rank: 31, label: 'Municipality' },
  nagar_panchayat: { class: 'local_body', rank: 32, label: 'Nagar Panchayat' },
  gram_panchayat: { class: 'local_body', rank: 33, label: 'Gram Panchayat' },
  // class: settlement (where people say they live)
  metro_city: { class: 'settlement', rank: 40, label: 'Metro City' },
  city: { class: 'settlement', rank: 41, label: 'City' },
  town: { class: 'settlement', rank: 42, label: 'Town' },
  village: { class: 'settlement', rank: 43, label: 'Village' },
  // class: subdivision (inside a settlement)
  suburb: { class: 'subdivision', rank: 50, label: 'Suburb' },
  area_cluster: { class: 'subdivision', rank: 50, label: 'Area cluster', legacy: true },
  ward: { class: 'subdivision', rank: 51, label: 'Ward' },
  locality: { class: 'subdivision', rank: 52, label: 'Locality' },
  neighbourhood: { class: 'subdivision', rank: 53, label: 'Neighbourhood', legacy: true },
  hamlet: { class: 'subdivision', rank: 54, label: 'Small Village' },
} as const satisfies Record<string, LocationTypeDef>;

export const LOCATION_TYPE_VALUES = Object.keys(LOCATION_TYPES) as [
  keyof typeof LOCATION_TYPES,
  ...(keyof typeof LOCATION_TYPES)[],
];

export const locationType = z.enum(LOCATION_TYPE_VALUES);
export type LocationType = z.infer<typeof locationType>;

const LOCATION_TYPES_MAP: Record<LocationType, LocationTypeDef> = LOCATION_TYPES;

export function isLegacyLocationType(type: LocationType): boolean {
  return LOCATION_TYPES_MAP[type].legacy === true;
}

export const LOCATION_CLASS_LABELS: Record<LocationClass, string> = {
  administrative: 'Administrative',
  local_body: 'Local Body',
  settlement: 'Settlement',
  subdivision: 'Subdivision',
};

const LOCATION_CLASS_ORDER: readonly LocationClass[] = [
  'administrative',
  'local_body',
  'settlement',
  'subdivision',
];

export type LocationTypeOption = { value: LocationType; label: string };
export type LocationTypeGroup = {
  class: LocationClass;
  label: string;
  options: LocationTypeOption[];
};

/**
 * Non-legacy types grouped by class (Administrative / Local Body /
 * Settlement / Subdivision), each sorted narrow → broad by rank. General-
 * purpose grouping — editorial/admin surfaces may need the full taxonomy.
 * For the member self-serve "Add a locality" picker, use
 * `memberInsertableLocationTypesByClass()` instead (narrower — see below).
 */
export function nonLegacyLocationTypesByClass(): LocationTypeGroup[] {
  return LOCATION_CLASS_ORDER.map((locationClass) => ({
    class: locationClass,
    label: LOCATION_CLASS_LABELS[locationClass],
    options: LOCATION_TYPE_VALUES.filter(
      (value) =>
        LOCATION_TYPES_MAP[value].class === locationClass && !LOCATION_TYPES_MAP[value].legacy,
    )
      .sort((a, b) => LOCATION_TYPES_MAP[a].rank - LOCATION_TYPES_MAP[b].rank)
      .map((value) => ({ value, label: LOCATION_TYPES_MAP[value].label })),
  })).filter((group) => group.options.length > 0);
}

/**
 * Classes a member may self-add via "Add a locality". Official
 * administrative (`country`…`block`) and local-body (`municipal_corporation`
 * …`gram_panchayat`) units are editorial/LGD-import-only — this is the
 * `localities_insert_member` RLS floor
 * (`supabase/migrations/20260703000002_p4_1_member_add_layer_widen.sql`),
 * mirrored here so the picker and the DB policy can't drift again.
 */
const MEMBER_INSERTABLE_CLASSES: readonly LocationClass[] = ['settlement', 'subdivision'];

export const MEMBER_INSERTABLE_LOCATION_TYPES = LOCATION_TYPE_VALUES.filter(
  (value) =>
    MEMBER_INSERTABLE_CLASSES.includes(LOCATION_TYPES_MAP[value].class) &&
    !LOCATION_TYPES_MAP[value].legacy,
) as [LocationType, ...LocationType[]];

export const memberInsertableLocationType = z.enum(MEMBER_INSERTABLE_LOCATION_TYPES);

/** Same grouping as `nonLegacyLocationTypesByClass()`, narrowed to member-insertable classes. */
export function memberInsertableLocationTypesByClass(): LocationTypeGroup[] {
  return nonLegacyLocationTypesByClass().filter((group) =>
    MEMBER_INSERTABLE_CLASSES.includes(group.class),
  );
}
