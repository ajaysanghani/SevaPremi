import { describe, it, expect } from 'vitest';
import { ZONE_KEYS, STATES_BY_ZONE, zoneForState, statesInZone } from './zones';

describe('zones', () => {
  it('has 6 zones', () => {
    expect(ZONE_KEYS).toHaveLength(6);
    expect(new Set(ZONE_KEYS)).toEqual(
      new Set(['north', 'south', 'east', 'west', 'central', 'northeast']),
    );
  });

  it('every state belongs to exactly one zone', () => {
    const counts = new Map<string, number>();
    for (const zone of ZONE_KEYS) {
      for (const state of STATES_BY_ZONE[zone]) {
        counts.set(state, (counts.get(state) ?? 0) + 1);
      }
    }
    for (const [state, count] of counts) {
      expect(count, `state ${state} appears in ${count} zones`).toBe(1);
    }
  });

  it('zoneForState resolves known states', () => {
    expect(zoneForState('Karnataka')).toBe('south');
    expect(zoneForState('Maharashtra')).toBe('west');
    expect(zoneForState('Meghalaya')).toBe('northeast');
    expect(zoneForState('Bihar')).toBe('east');
    expect(zoneForState('Madhya Pradesh')).toBe('central');
    expect(zoneForState('Delhi')).toBe('north');
  });

  it('zoneForState returns null for unknown', () => {
    expect(zoneForState('Atlantis')).toBeNull();
  });

  it('statesInZone returns the same set as STATES_BY_ZONE', () => {
    expect(statesInZone('south')).toEqual(STATES_BY_ZONE.south);
  });
});
