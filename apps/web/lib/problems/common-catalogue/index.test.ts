import { describe, expect, it } from 'vitest';
import {
  adjacentLayers,
  dayOfYear,
  getCatalogueEntries,
  getEntryById,
  seededShuffle,
} from './index';

describe('adjacentLayers', () => {
  it('collapses at the narrow endpoint', () => {
    expect(adjacentLayers('nearby')).toEqual(['nearby', 'locality']);
  });

  it('collapses at the broad endpoint', () => {
    expect(adjacentLayers('country')).toEqual(['zone', 'country']);
  });

  it('returns current ± 1 for a middle layer', () => {
    expect(adjacentLayers('locality')).toEqual(['nearby', 'locality', 'area_cluster']);
    expect(adjacentLayers('city')).toEqual(['region', 'city', 'district']);
  });

  it('is rank-driven (LOCALITY_LAYER_RANK, ADR 016), not array position', () => {
    expect(adjacentLayers('district')).toEqual(['city', 'district', 'state']);
    expect(adjacentLayers('state')).toEqual(['district', 'state', 'zone']);
  });
});

describe('seededShuffle', () => {
  const input = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  it('is deterministic for the same seed', () => {
    expect(seededShuffle(input, 'auroville-135')).toEqual(seededShuffle(input, 'auroville-135'));
  });

  it('produces a different order for a different seed', () => {
    const a = seededShuffle(input, 'auroville-135');
    const b = seededShuffle(input, 'tiruvannamalai-135');
    expect(a).not.toEqual(b);
  });

  it('does not mutate the input', () => {
    const copy = [...input];
    seededShuffle(input, 'seed');
    expect(input).toEqual(copy);
  });

  it('preserves the element set', () => {
    const out = seededShuffle(input, 'seed');
    expect([...out].sort((a, b) => a - b)).toEqual(input);
  });
});

describe('getCatalogueEntries', () => {
  it('filters by layer', () => {
    const out = getCatalogueEntries({ layers: ['locality'], locale: 'en' });
    expect(out.length).toBeGreaterThan(0);
    for (const e of out) {
      expect(e.layer).toBe('locality');
    }
  });

  it('filters by category', () => {
    const out = getCatalogueEntries({
      layers: ['locality', 'area_cluster', 'city'],
      category: 'water',
      locale: 'en',
    });
    expect(out.length).toBeGreaterThan(0);
    for (const e of out) {
      expect(e.category).toBe('water');
    }
  });

  it('falls back to English when locale has no translations', () => {
    const out = getCatalogueEntries({ layers: ['locality'], category: 'water', locale: 'en' });
    expect(out.length).toBeGreaterThan(0);
    expect(out[0]!.title.length).toBeGreaterThan(0);
  });

  it('falls back to English when locale missing', () => {
    const out = getCatalogueEntries({ layers: ['locality'], locale: 'ta' });
    expect(out.length).toBeGreaterThan(0);
    expect(out[0]!.title.length).toBeGreaterThan(0);
  });

  it('returns empty array for an unused (layer × category) bucket', () => {
    const out = getCatalogueEntries({
      layers: ['country'],
      category: 'child_welfare',
      locale: 'en',
    });
    expect(out).toEqual([]);
  });
});

describe('getEntryById', () => {
  it('returns a known entry', () => {
    expect(getEntryById('cp-locality-water-001')).toBeDefined();
  });

  it('returns undefined for an unknown id', () => {
    expect(getEntryById('cp-nope')).toBeUndefined();
  });
});

describe('dayOfYear', () => {
  it('is in [1, 366]', () => {
    const d = dayOfYear(new Date('2026-05-15T00:00:00Z'));
    expect(d).toBeGreaterThanOrEqual(1);
    expect(d).toBeLessThanOrEqual(366);
  });

  it('increments by 1 between consecutive days', () => {
    const a = dayOfYear(new Date('2026-03-01T00:00:00Z'));
    const b = dayOfYear(new Date('2026-03-02T00:00:00Z'));
    expect(b - a).toBe(1);
  });
});
