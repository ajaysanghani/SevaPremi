// Stopgap: maps pilot-locality UUIDs to one of the 9 LOCALITY_LAYERS.
// `localities.type` exists today but uses a different vocabulary
// ('city', 'state', 'taluka', 'ward'); LOCALITY_LAYERS is the canonical
// set we render against. Delete this file when P2.2 ships the
// `localities.layer` column and resolveLocalityBySlug returns it.

import type { LocalityLayer } from '@sevapremi/validators';

export const PILOT_LOCALITY_LAYER: Record<string, LocalityLayer> = {
  // Tier-3 / small towns — locality scope
  '10000000-0000-0000-0000-000000000001': 'locality', // Auroville
  '10000000-0000-0000-0000-000000000002': 'locality', // Tiruvannamalai
  '10000000-0000-0000-0000-000000000003': 'locality', // Dharamshala
  '10000000-0000-0000-0000-000000000004': 'locality', // Bir
  '10000000-0000-0000-0000-000000000008': 'locality', // Patdi Block
  // Metro wards — locality scope (ward = neighbourhood)
  '10000000-0000-0000-0000-000000000009': 'locality', // Bengaluru Ward
  '10000000-0000-0000-0000-000000000010': 'locality', // Pune Ward
  '10000000-0000-0000-0000-000000000011': 'locality', // Mumbai Ward
  // Tier-2 cities
  '10000000-0000-0000-0000-000000000005': 'city', // Guwahati
  '10000000-0000-0000-0000-000000000012': 'city', // Jaipur
  // States
  '10000000-0000-0000-0000-000000000006': 'state', // Meghalaya
  '10000000-0000-0000-0000-000000000007': 'state', // Nagaland
};

const TYPE_FALLBACK: Record<string, LocalityLayer> = {
  ward: 'locality',
  taluka: 'locality',
  village: 'locality',
  city: 'city',
  district: 'district',
  state: 'state',
  country: 'country',
};

export function getLayerForLocality(
  id: string | null | undefined,
  fallbackType?: string | null,
): LocalityLayer {
  if (id && PILOT_LOCALITY_LAYER[id]) return PILOT_LOCALITY_LAYER[id]!;
  if (fallbackType && TYPE_FALLBACK[fallbackType]) return TYPE_FALLBACK[fallbackType]!;
  return 'locality';
}
