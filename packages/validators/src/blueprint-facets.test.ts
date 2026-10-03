import { describe, it, expect } from 'vitest';
import {
  AGE_BAND_VALUES,
  ACTOR_RUNG_VALUES,
  SETTLEMENT_FACET_LABELS,
  blueprintFacetRowsV1,
  facetRowsToMarkdown,
  facetValues,
  isFacetedSectionKey,
  type BlueprintFacetRowsV1,
} from './blueprint-facets';
import { SETTLEMENT_SCALES } from './location-classification';

describe('vocabularies', () => {
  it('four age bands, coarse-to-old', () => {
    expect(AGE_BAND_VALUES).toMatchInlineSnapshot(`
      [
        "kids",
        "youth",
        "adults",
        "seniors",
      ]
    `);
  });

  it('six actor rungs, matching the P4.16 ladder', () => {
    expect(ACTOR_RUNG_VALUES).toMatchInlineSnapshot(`
      [
        "individual",
        "family",
        "community",
        "ngo",
        "csr",
        "government",
      ]
    `);
  });

  it('settlement facet labels are derived from the one scale vocabulary', () => {
    expect(Object.values(SETTLEMENT_FACET_LABELS)).toEqual([...SETTLEMENT_SCALES]);
  });

  it('recognises exactly the three faceted section keys', () => {
    expect(isFacetedSectionKey('age-participation')).toBe(true);
    expect(isFacetedSectionKey('settlement-adaptation')).toBe(true);
    expect(isFacetedSectionKey('appropriate-technology')).toBe(true);
    expect(isFacetedSectionKey('problem-understanding')).toBe(false);
  });
});

describe('blueprintFacetRowsV1 validation', () => {
  const base = { v: 1 as const, rows: [{ text: 'Do the thing' }] };

  it('accepts a minimal unscoped row', () => {
    expect(blueprintFacetRowsV1.safeParse(base).success).toBe(true);
  });

  it('rejects an empty rows array', () => {
    expect(blueprintFacetRowsV1.safeParse({ v: 1, rows: [] }).success).toBe(false);
  });

  it('rejects unknown age, settlement and actor values', () => {
    expect(
      blueprintFacetRowsV1.safeParse({ v: 1, rows: [{ text: 'x y z', ages: ['toddlers'] }] })
        .success,
    ).toBe(false);
    expect(
      blueprintFacetRowsV1.safeParse({ v: 1, rows: [{ text: 'x y z', settlements: ['metro'] }] })
        .success,
    ).toBe(false);
    expect(
      blueprintFacetRowsV1.safeParse({ v: 1, rows: [{ text: 'x y z', actor: 'panchayat' }] })
        .success,
    ).toBe(false);
  });

  it('rejects an empty scope array — omit the key instead of passing []', () => {
    expect(
      blueprintFacetRowsV1.safeParse({ v: 1, rows: [{ text: 'x y z', ages: [] }] }).success,
    ).toBe(false);
  });
});

describe('facetRowsToMarkdown', () => {
  const data: BlueprintFacetRowsV1 = {
    v: 1,
    intro: 'Everyone has a rung.',
    rows: [
      { text: 'Run the 7-day audit', ages: ['youth', 'adults'] },
      { text: 'Walk the evening play hour', ages: ['seniors'], settlements: ['village', 'town'] },
      { text: 'Sign the family agreement' },
    ],
  };

  it('groups by age, keeps the intro, and repeats unscoped rows under every band', () => {
    const md = facetRowsToMarkdown(data, 'age');
    expect(md).toMatchInlineSnapshot(`
      "Everyone has a rung.

      ### Kids (0–12)

      - Sign the family agreement

      ### Youth (13–25)

      - Run the 7-day audit
      - Sign the family agreement

      ### Adults (26–59)

      - Run the 7-day audit
      - Sign the family agreement

      ### Seniors (60+)

      - Walk the evening play hour _(Town · Village)_
      - Sign the family agreement"
    `);
  });

  it('annotates place-scoped rows so a villager cannot mistake a city instruction', () => {
    expect(facetRowsToMarkdown(data, 'age')).toContain('_(Town · Village)_');
  });

  it('groups by settlement, largest first', () => {
    const md = facetRowsToMarkdown(data, 'settlement');
    const headings = [...md.matchAll(/^### (.+)$/gm)].map((m) => m[1]);
    expect(headings).toEqual(['Mega City', 'Large City', 'Small City', 'Town', 'Village']);
  });

  it('omits a band that no row applies to', () => {
    const md = facetRowsToMarkdown({ v: 1, rows: [{ text: 'Only kids', ages: ['kids'] }] }, 'age');
    expect(md).toContain('### Kids');
    expect(md).not.toContain('### Seniors');
  });
});

describe('facetValues', () => {
  it('an unscoped row contributes every value — it applies to everyone', () => {
    expect(facetValues({ v: 1, rows: [{ text: 'Applies to all' }] })).toEqual({
      ages: ['kids', 'youth', 'adults', 'seniors'],
      settlements: ['mega-city', 'large-city', 'small-city', 'town', 'village'],
    });
  });

  it('scoped rows narrow the facets and keep canonical order', () => {
    expect(
      facetValues({
        v: 1,
        rows: [
          { text: 'Seniors only', ages: ['seniors'], settlements: ['village'] },
          { text: 'Kids too', ages: ['kids'], settlements: ['town'] },
        ],
      }),
    ).toEqual({ ages: ['kids', 'seniors'], settlements: ['town', 'village'] });
  });
});
