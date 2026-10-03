import { describe, it, expect } from 'vitest';
import {
  LOCALITY_HUB_VIEWS,
  LOCALITY_LAYERS,
  LOCALITY_LAYER_TO_LOCATION_TYPE,
  LOCALITY_LAYER_RANK,
  DEFAULT_LOCALITY_HUB_VIEW,
  localityHubView,
  localityLayer,
  localityLayerLabel,
  localitySlug,
  resolveLocalityHubView,
} from './locality-hub';
import { LOCATION_TYPES } from './location-types';

describe('locality-hub validators', () => {
  it('exposes exactly three views', () => {
    expect(LOCALITY_HUB_VIEWS).toEqual(['topics', 'recent', 'stakeholders']);
  });

  it('default view is topics', () => {
    expect(DEFAULT_LOCALITY_HUB_VIEW).toBe('topics');
    expect(resolveLocalityHubView(undefined)).toBe('topics');
    expect(resolveLocalityHubView('recent')).toBe('recent');
  });

  it('localityHubView rejects unknown values', () => {
    expect(localityHubView.safeParse('topics').success).toBe(true);
    expect(localityHubView.safeParse('missions').success).toBe(false);
  });

  it('LOCALITY_LAYERS mirrors the ADR-001 → LOCATION_TYPES compat map', () => {
    expect(LOCALITY_LAYERS).toEqual(Object.keys(LOCALITY_LAYER_TO_LOCATION_TYPE));
    for (const layer of LOCALITY_LAYERS) {
      expect(LOCATION_TYPES[LOCALITY_LAYER_TO_LOCATION_TYPE[layer]]).toBeDefined();
      expect(localityLayer.safeParse(layer).success).toBe(true);
      expect(localityLayerLabel(layer).length).toBeGreaterThan(0);
    }
  });

  it('LOCALITY_LAYER_RANK is monotonically broader (lower) narrow→broad', () => {
    const ranks = LOCALITY_LAYERS.map((layer) => LOCALITY_LAYER_RANK[layer]);
    for (let i = 1; i < ranks.length; i++) {
      expect(
        ranks[i],
        `${LOCALITY_LAYERS[i]} should be broader than ${LOCALITY_LAYERS[i - 1]}`,
      ).toBeLessThan(ranks[i - 1]!);
    }
  });

  it('localitySlug rejects whitespace, slashes, and uppercase', () => {
    expect(localitySlug.safeParse('bengaluru-urban').success).toBe(true);
    expect(localitySlug.safeParse('Bengaluru Urban').success).toBe(false);
    expect(localitySlug.safeParse('north/bengaluru').success).toBe(false);
    expect(localitySlug.safeParse('').success).toBe(false);
  });
});
