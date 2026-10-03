import { describe, it, expect } from 'vitest';
import {
  BLUEPRINT_OUTLINE,
  FACETED_SECTION_KEYS,
  FACET_GROUPING_BY_SECTION,
  blueprintFacetRowsV1,
  facetRowsToMarkdown,
  type FacetedSectionKey,
} from '@sevapremi/validators';
import { BLUEPRINTS } from '../seed/blueprints-locality-lens';

// The seed validates facet payloads at run time — but that run time is a
// `db-deploy` dispatch against Test or Live. Catching a malformed row here
// means catching it in CI instead of half way through a Live seed.

const OUTLINE_KEYS = new Set(BLUEPRINT_OUTLINE.map((s) => s.key));

describe('blueprints-locality-lens seed data', () => {
  it('seeds exactly the 5 P4.16 blueprints, with stable slugs', () => {
    expect(BLUEPRINTS.map((b) => b.slug)).toMatchInlineSnapshot(`
      [
        "screen-dependency-reset",
        "elder-companionship-circle",
        "safe-streets-crash-prevention",
        "clean-air-at-home",
        "digital-fraud-shield",
      ]
    `);
  });

  it('every prose section key is a real outline key', () => {
    for (const b of BLUEPRINTS) {
      for (const key of Object.keys(b.sections)) {
        expect(OUTLINE_KEYS.has(key), `${b.slug} → ${key}`).toBe(true);
      }
    }
  });

  it('every blueprint carries all three P4.17 faceted sections', () => {
    for (const b of BLUEPRINTS) {
      expect(Object.keys(b.facets ?? {}).sort(), b.slug).toEqual([...FACETED_SECTION_KEYS].sort());
    }
  });

  it('every facet payload validates', () => {
    for (const b of BLUEPRINTS) {
      for (const [key, rows] of Object.entries(b.facets ?? {})) {
        const parsed = blueprintFacetRowsV1.safeParse(rows);
        expect(parsed.success, `${b.slug} → ${key}: ${JSON.stringify(parsed.error?.issues)}`).toBe(
          true,
        );
      }
    }
  });

  it('generates non-empty markdown for every faceted section', () => {
    for (const b of BLUEPRINTS) {
      for (const [key, rows] of Object.entries(b.facets ?? {})) {
        const parsed = blueprintFacetRowsV1.parse(rows);
        const md = facetRowsToMarkdown(parsed, FACET_GROUPING_BY_SECTION[key as FacetedSectionKey]);
        expect(md.length, `${b.slug} → ${key}`).toBeGreaterThan(100);
      }
    }
  });

  it('the old 8-value settlement vocabulary is gone from every section', () => {
    // These strings shipped to Live in P4.16 and are replaced by the 5 bands.
    const RETIRED = ['Mega Metro', 'Large Village', 'Small Village', 'What changes by settlement'];
    for (const b of BLUEPRINTS) {
      const haystack = [
        ...Object.values(b.sections),
        ...Object.values(b.facets ?? {}).flatMap((f) => f.rows.map((r) => r.text)),
      ].join('\n');
      for (const term of RETIRED) {
        expect(haystack.includes(term), `${b.slug} still mentions "${term}"`).toBe(false);
      }
    }
  });

  it('the age ladder gives every band something to do', () => {
    for (const b of BLUEPRINTS) {
      const rows = b.facets?.['age-participation']?.rows ?? [];
      for (const band of ['kids', 'youth', 'adults', 'seniors'] as const) {
        const has = rows.some((r) => !r.ages || r.ages.includes(band));
        expect(has, `${b.slug} has nothing for ${band}`).toBe(true);
      }
    }
  });

  it('the settlement lens covers every one of the five bands', () => {
    for (const b of BLUEPRINTS) {
      const rows = b.facets?.['settlement-adaptation']?.rows ?? [];
      for (const place of ['mega-city', 'large-city', 'small-city', 'town', 'village'] as const) {
        const has = rows.some((r) => !r.settlements || r.settlements.includes(place));
        expect(has, `${b.slug} says nothing about ${place}`).toBe(true);
      }
    }
  });

  it('every technology section names something to avoid', () => {
    // The "what to avoid" line is the point of the section — without it this is
    // a shopping list, and someone will sell the locality the extractive option.
    for (const b of BLUEPRINTS) {
      const rows = b.facets?.['appropriate-technology']?.rows ?? [];
      const avoids = rows.filter((r) => r.text.includes('Avoid'));
      expect(avoids.length, `${b.slug} names nothing to avoid`).toBeGreaterThanOrEqual(2);
    }
  });
});
