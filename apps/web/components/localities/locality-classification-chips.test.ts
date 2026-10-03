import { describe, it, expect } from 'vitest';
import { resolveClassificationChips } from './locality-classification-chips';

// Classified fixture: Tiruvannamalai, per plan §8.
const CLASSIFIED_METADATA = {
  classification: {
    v: 1,
    population_band: '1l-10l',
    population_estimate: 145_278,
    population_year: 2011,
    economies: ['pilgrimage-spiritual', 'trade-commerce', 'agriculture'],
    terrain: 'plains',
    designations: ['pilgrimage-centre'],
    climate_risks: ['drought-prone', 'water-stressed'],
    classified_by: 'seed',
    classified_at: '2026-07-03',
  },
};

describe('resolveClassificationChips — classified fixture', () => {
  it('renders scale, archetype, economies (max 3), and designations', () => {
    const result = resolveClassificationChips('city', CLASSIFIED_METADATA, 'temple-town');
    expect(result).not.toBeNull();
    expect(result?.scaleLabel).toBe('Small City');
    expect(result?.archetypeLabel).toBe('Temple Town');
    expect(result?.economyLabels).toEqual([
      'Pilgrimage & Spiritual Tourism',
      'Trade & Commerce',
      'Agriculture',
    ]);
    expect(result?.designationLabels).toEqual(['Pilgrimage Centre']);
  });

  it('renders exactly 3 economies when 3 are present (schema caps the array at 3)', () => {
    const result = resolveClassificationChips(
      'city',
      { classification: { v: 1, economies: ['agriculture', 'tourism', 'services'] } },
      null,
    );
    expect(result?.economyLabels).toHaveLength(3);
  });

  it('renders a sensitive designation through the same field as any other', () => {
    const result = resolveClassificationChips(
      'city',
      { classification: { v: 1, designations: ['sixth-schedule-area'] } },
      null,
    );
    expect(result?.designationLabels).toEqual(['Sixth Schedule Area']);
  });

  it('archetypeLabel is null when archetype is not a recognised value', () => {
    const result = resolveClassificationChips('city', CLASSIFIED_METADATA, 'not-a-real-archetype');
    expect(result?.archetypeLabel).toBeNull();
  });
});

describe('resolveClassificationChips — unclassified fixture', () => {
  it('returns null for an empty metadata object (member-added row)', () => {
    expect(resolveClassificationChips('village', {}, null)).toBeNull();
  });

  it('returns null for null/undefined metadata', () => {
    expect(resolveClassificationChips('village', null, null)).toBeNull();
    expect(resolveClassificationChips('village', undefined, null)).toBeNull();
  });

  it('returns null when metadata.classification fails schema validation', () => {
    const result = resolveClassificationChips(
      'village',
      { classification: { v: 1, economies: ['not-a-real-economy'] } },
      null,
    );
    expect(result).toBeNull();
  });

  it('returns null when metadata has unrelated keys but no classification', () => {
    expect(resolveClassificationChips('village', { someOtherKey: true }, null)).toBeNull();
  });
});
