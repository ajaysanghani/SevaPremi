import {
  MissionScopeLayerEnum,
  LOCATION_TYPES,
  type MissionScopeLayer,
} from '@sevapremi/validators';

export const MISSION_SCOPE_LAYERS = MissionScopeLayerEnum.options;

// missions.scope_layer describes a mission's operational reach, not a
// place — only 'district' and 'state' name an exact, unambiguous
// LOCATION_TYPES place-type, so those two read from there. 'macro_region'
// keeps its own label rather than borrowing LOCATION_TYPES.macro_region's
// "Zone" (that would collide with the unrelated locality-hub 'zone' layer,
// which already renders as "Zone" — same word, two different taxonomy
// concepts). 'national' has no single-place equivalent at all (closest is
// 'country', a different concept: a mission's nationwide reach isn't "the
// country" as a place).
export const MISSION_SCOPE_LAYER_LABELS: Record<MissionScopeLayer, string> = {
  district: LOCATION_TYPES.district.label,
  state: LOCATION_TYPES.state.label,
  macro_region: 'Macro-region',
  national: 'National',
};

function isMissionScopeLayer(value: string): value is MissionScopeLayer {
  return (MISSION_SCOPE_LAYERS as readonly string[]).includes(value);
}

/** DB rows carry `scope_layer` as a loose `string | null` — falls back to the raw value for anything outside the enum. */
export function missionScopeLayerLabel(layer: string | null | undefined): string {
  if (layer && isMissionScopeLayer(layer)) return MISSION_SCOPE_LAYER_LABELS[layer];
  return layer ?? '';
}
