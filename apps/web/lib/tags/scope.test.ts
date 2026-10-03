import { describe, it, expect } from 'vitest';
import {
  haversineKm,
  localitiesWithinRadiusKm,
  ancestorOfType,
  localitiesInZone,
  type LocalityRow,
} from './scope';

const ROWS: LocalityRow[] = [
  { id: 'tn', name: 'Tamil Nadu', type: 'state', parent_id: null, lat: 11, lng: 78 },
  { id: 'ka', name: 'Karnataka', type: 'state', parent_id: null, lat: 14, lng: 76 },
  { id: 'kl', name: 'Kerala', type: 'state', parent_id: null, lat: 10, lng: 76 },
  {
    id: 'blr-d',
    name: 'Bengaluru Urban',
    type: 'district',
    parent_id: 'ka',
    lat: 12.97,
    lng: 77.59,
  },
  { id: 'blr-c', name: 'Bengaluru', type: 'city', parent_id: 'blr-d', lat: 12.97, lng: 77.59 },
  { id: 'kor', name: 'Koramangala', type: 'ward', parent_id: 'blr-c', lat: 12.93, lng: 77.62 },
];

describe('haversineKm', () => {
  it('returns 0 for the same point', () => {
    expect(haversineKm({ lat: 12.97, lng: 77.59 }, { lat: 12.97, lng: 77.59 })).toBeCloseTo(0, 3);
  });

  it('returns ~5 km for a 5 km offset', () => {
    const km = haversineKm({ lat: 12.97, lng: 77.59 }, { lat: 13.015, lng: 77.59 });
    expect(km).toBeGreaterThan(4.5);
    expect(km).toBeLessThan(5.5);
  });
});

describe('localitiesWithinRadiusKm', () => {
  it('returns ids whose centroid is inside the radius', () => {
    const ids = localitiesWithinRadiusKm({ lat: 12.97, lng: 77.59 }, 10, ROWS);
    expect(ids).toContain('blr-c');
    expect(ids).toContain('kor');
    expect(ids).not.toContain('kl');
  });

  it('returns empty when radius is 0', () => {
    const ids = localitiesWithinRadiusKm({ lat: 0, lng: 0 }, 0, ROWS);
    expect(ids).toHaveLength(0);
  });

  it('skips rows missing lat/lng', () => {
    const incomplete: LocalityRow[] = [
      { id: 'x', name: 'X', type: 'ward', parent_id: null, lat: null, lng: null },
    ];
    expect(localitiesWithinRadiusKm({ lat: 0, lng: 0 }, 1000, incomplete)).toHaveLength(0);
  });
});

describe('ancestorOfType', () => {
  it('walks up the tree to find the matching ancestor', () => {
    const city = ancestorOfType('kor', 'city', ROWS);
    expect(city?.id).toBe('blr-c');
    const district = ancestorOfType('kor', 'district', ROWS);
    expect(district?.id).toBe('blr-d');
    const state = ancestorOfType('kor', 'state', ROWS);
    expect(state?.id).toBe('ka');
  });

  it('returns the start row if it already matches', () => {
    expect(ancestorOfType('blr-c', 'city', ROWS)?.id).toBe('blr-c');
  });

  it('returns null when the type is not in the chain', () => {
    expect(ancestorOfType('kor', 'block', ROWS)).toBeNull();
  });
});

describe('localitiesInZone', () => {
  it('returns state ids whose name belongs to the zone', () => {
    const ids = localitiesInZone('south', ROWS);
    expect(ids).toContain('tn');
    expect(ids).toContain('ka');
    expect(ids).toContain('kl');
  });

  it('returns empty array for an empty zone match', () => {
    const empty: LocalityRow[] = [];
    expect(localitiesInZone('south', empty)).toEqual([]);
  });
});
