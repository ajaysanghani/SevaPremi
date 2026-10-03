import { describe, it, expect } from 'vitest';
import { ARCHETYPE_VALUES } from '@sevapremi/validators';
import { LOCALITY_AFFINITY } from './locality-affinity';
import { NEW_CATEGORY_SLUGS, NEW_TAG_SLUGS } from '@sevapremi/db/seed/taxonomy-rural-expansion';
import { EXISTING_CATEGORY_SLUGS } from '@sevapremi/db/seed/problem-categories';
import { EXISTING_TAG_SLUGS } from '@sevapremi/db/seed/approved-tags';

const ALL_CATEGORY_SLUGS = new Set([...EXISTING_CATEGORY_SLUGS, ...NEW_CATEGORY_SLUGS]);
const ALL_TAG_SLUGS = new Set([...EXISTING_TAG_SLUGS, ...NEW_TAG_SLUGS]);

describe('LOCALITY_AFFINITY', () => {
  it('has exactly one entry per archetype', () => {
    expect(Object.keys(LOCALITY_AFFINITY).sort()).toEqual([...ARCHETYPE_VALUES].sort());
  });

  it('matches the exact archetype key snapshot', () => {
    expect(Object.keys(LOCALITY_AFFINITY)).toMatchInlineSnapshot(`
      [
        "metro-megacity",
        "it-education-metro",
        "gateway-metro",
        "heritage-trade-city",
        "temple-town",
        "hill-station-town",
        "hill-capital-city",
        "adventure-tourism-village",
        "intentional-township",
        "tribal-heritage-village",
        "himalayan-farm-village",
        "salt-pan-settlement",
        "metro-suburb",
        "peri-urban-town",
        "remote-hamlet",
      ]
    `);
  });

  it('every archetype has at least one category and one tag', () => {
    for (const archetype of ARCHETYPE_VALUES) {
      const entry = LOCALITY_AFFINITY[archetype];
      expect(entry.categorySlugs.length, `${archetype} has no categorySlugs`).toBeGreaterThan(0);
      expect(entry.tagSlugs.length, `${archetype} has no tagSlugs`).toBeGreaterThan(0);
    }
  });

  it('every categorySlug exists in the existing or new taxonomy-rural-expansion catalog', () => {
    for (const archetype of ARCHETYPE_VALUES) {
      for (const slug of LOCALITY_AFFINITY[archetype].categorySlugs) {
        expect(
          ALL_CATEGORY_SLUGS.has(slug),
          `${archetype} references unknown category '${slug}'`,
        ).toBe(true);
      }
    }
  });

  it('every tagSlug exists in the existing or new taxonomy-rural-expansion catalog', () => {
    for (const archetype of ARCHETYPE_VALUES) {
      for (const slug of LOCALITY_AFFINITY[archetype].tagSlugs) {
        expect(ALL_TAG_SLUGS.has(slug), `${archetype} references unknown tag '${slug}'`).toBe(true);
      }
    }
  });
});
