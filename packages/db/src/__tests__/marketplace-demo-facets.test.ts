import { describe, it, expect } from 'vitest';
import {
  AGE_BAND_VALUES,
  ACTOR_RUNG_VALUES,
  FACETED_SECTION_KEYS,
  FACET_GROUPING_BY_SECTION,
  blueprintFacetRowsV1,
  facetRowsToMarkdown,
  type FacetedSectionKey,
} from '@sevapremi/validators';
import { BLUEPRINTS } from '../seed/marketplace-demo';
import { MARKETPLACE_FACETS } from '../seed/marketplace-demo-facets';

// The 30 marketplace blueprints were authored in bulk (P4.17 slice 6b). Bulk
// authoring is exactly where coverage gaps and over-length rows hide, so every
// invariant the house style depends on is asserted here rather than trusted.

const PLACES = ['mega-city', 'large-city', 'small-city', 'town', 'village'] as const;

describe('marketplace-demo P4.17 facets', () => {
  it('covers all 30 blueprints', () => {
    expect(BLUEPRINTS).toHaveLength(30);
    const missing = BLUEPRINTS.filter((b) => !MARKETPLACE_FACETS[b.slug]).map((b) => b.slug);
    expect(missing, `blueprints without facets: ${missing.join(', ')}`).toEqual([]);
  });

  it('every blueprint carries all three faceted sections', () => {
    for (const b of BLUEPRINTS) {
      expect(Object.keys(MARKETPLACE_FACETS[b.slug] ?? {}).sort(), b.slug).toEqual(
        [...FACETED_SECTION_KEYS].sort(),
      );
    }
  });

  it('every facet payload validates (this is what the 400-char limit catches)', () => {
    for (const b of BLUEPRINTS) {
      for (const [key, rows] of Object.entries(MARKETPLACE_FACETS[b.slug] ?? {})) {
        const parsed = blueprintFacetRowsV1.safeParse(rows);
        expect(
          parsed.success,
          `${b.slug} → ${key}: ${JSON.stringify(parsed.error?.issues, null, 1)}`,
        ).toBe(true);
      }
    }
  });

  it('generates non-empty markdown for every faceted section', () => {
    for (const b of BLUEPRINTS) {
      for (const [key, rows] of Object.entries(MARKETPLACE_FACETS[b.slug] ?? {})) {
        const md = facetRowsToMarkdown(
          blueprintFacetRowsV1.parse(rows),
          FACET_GROUPING_BY_SECTION[key as FacetedSectionKey],
        );
        expect(md.length, `${b.slug} → ${key}`).toBeGreaterThan(100);
      }
    }
  });

  it('the age ladder gives every band something to do', () => {
    for (const b of BLUEPRINTS) {
      const rows = MARKETPLACE_FACETS[b.slug]?.['age-participation']?.rows ?? [];
      for (const band of AGE_BAND_VALUES) {
        const has = rows.some((r) => !r.ages || r.ages.includes(band));
        expect(has, `${b.slug} has nothing for ${band}`).toBe(true);
      }
    }
  });

  it('the settlement lens covers every one of the five bands', () => {
    for (const b of BLUEPRINTS) {
      const rows = MARKETPLACE_FACETS[b.slug]?.['settlement-adaptation']?.rows ?? [];
      for (const place of PLACES) {
        const has = rows.some((r) => !r.settlements || r.settlements.includes(place));
        expect(has, `${b.slug} says nothing about ${place}`).toBe(true);
      }
    }
  });

  it('every technology section names at least two things to avoid', () => {
    // Without this the section is a shopping list, and someone will sell the
    // locality the extractive option.
    for (const b of BLUEPRINTS) {
      const rows = MARKETPLACE_FACETS[b.slug]?.['appropriate-technology']?.rows ?? [];
      const avoids = rows.filter((r) => r.text.includes('Avoid'));
      expect(avoids.length, `${b.slug} names too few things to avoid`).toBeGreaterThanOrEqual(2);
    }
  });

  it('every age row declares an actor rung', () => {
    for (const b of BLUEPRINTS) {
      for (const r of MARKETPLACE_FACETS[b.slug]?.['age-participation']?.rows ?? []) {
        expect(r.actor && ACTOR_RUNG_VALUES.includes(r.actor), `${b.slug}: "${r.text}"`).toBe(true);
      }
    }
  });

  it('no blueprint reuses another blueprint rows verbatim', () => {
    // Bulk authoring across parallel batches is where copy-paste creeps in.
    const seen = new Map<string, string>();
    for (const b of BLUEPRINTS) {
      for (const rows of Object.values(MARKETPLACE_FACETS[b.slug] ?? {})) {
        for (const r of rows.rows) {
          const prior = seen.get(r.text);
          expect(prior, `"${r.text.slice(0, 60)}…" appears in both ${prior} and ${b.slug}`).toBe(
            undefined,
          );
          seen.set(r.text, b.slug);
        }
      }
    }
  });

  it('the retired 8-value settlement vocabulary appears nowhere', () => {
    for (const b of BLUEPRINTS) {
      const haystack = Object.values(MARKETPLACE_FACETS[b.slug] ?? {})
        .flatMap((f) => [f.intro ?? '', ...f.rows.map((r) => r.text)])
        .join('\n');
      for (const term of ['Mega Metro', 'Large Village', 'Small Village']) {
        expect(haystack.includes(term), `${b.slug} still mentions "${term}"`).toBe(false);
      }
    }
  });
});
