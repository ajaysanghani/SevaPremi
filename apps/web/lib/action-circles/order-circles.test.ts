import { describe, it, expect } from 'vitest';
import { orderCirclesNearToFar } from './get-public-action-circles';

type C = { id: string; distance_km?: number | null; created_at: string };

describe('orderCirclesNearToFar', () => {
  it('orders nearest first when a viewer is present', () => {
    const circles: C[] = [
      { id: 'far', distance_km: 40, created_at: '2026-06-10' },
      { id: 'near', distance_km: 2, created_at: '2026-06-01' },
      { id: 'mid', distance_km: 12, created_at: '2026-06-15' },
    ];
    expect(orderCirclesNearToFar(circles, true).map((c) => c.id)).toEqual(['near', 'mid', 'far']);
  });

  it('sinks coordinate-less circles to the bottom, newest-first among them', () => {
    const circles: C[] = [
      { id: 'nogeo-old', distance_km: null, created_at: '2026-06-01' },
      { id: 'near', distance_km: 3, created_at: '2026-06-02' },
      { id: 'nogeo-new', distance_km: null, created_at: '2026-06-20' },
    ];
    expect(orderCirclesNearToFar(circles, true).map((c) => c.id)).toEqual([
      'near',
      'nogeo-new',
      'nogeo-old',
    ]);
  });

  it('falls back to newest-first when there is no viewer', () => {
    const circles: C[] = [
      { id: 'a', distance_km: 2, created_at: '2026-06-01' },
      { id: 'b', distance_km: 99, created_at: '2026-06-20' },
    ];
    expect(orderCirclesNearToFar(circles, false).map((c) => c.id)).toEqual(['b', 'a']);
  });

  it('does not mutate the input array', () => {
    const circles: C[] = [
      { id: 'a', distance_km: 9, created_at: '2026-06-01' },
      { id: 'b', distance_km: 1, created_at: '2026-06-02' },
    ];
    const copy = [...circles];
    orderCirclesNearToFar(circles, true);
    expect(circles).toEqual(copy);
  });
});
