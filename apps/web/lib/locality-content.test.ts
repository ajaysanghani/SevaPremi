import { describe, it, expect } from 'vitest';
import { localityLayer, localityLayerLabel } from '@sevapremi/validators';
import { LOCALITY_CONTENT, CURATED_LOCALITY_SLUGS, getLocalityContent } from './locality-content';

describe('LOCALITY_CONTENT', () => {
  it('has at least the 11 priority pilot localities', () => {
    expect(CURATED_LOCALITY_SLUGS.length).toBeGreaterThanOrEqual(11);
  });

  it('every entry has a label, one-liner, description, exactly 3 challenges, and a breadcrumb', () => {
    for (const slug of CURATED_LOCALITY_SLUGS) {
      const entry = LOCALITY_CONTENT[slug];
      expect(entry, `missing entry for ${slug}`).toBeDefined();
      expect(entry.slug).toBe(slug);
      expect(entry.label_en.trim().length).toBeGreaterThan(0);
      expect(entry.one_liner_en.trim().length).toBeGreaterThan(20);
      expect(entry.description_en.trim().length).toBeGreaterThan(60);
      expect(entry.description_en.length, `description for ${slug} too long`).toBeLessThan(500);
      expect(entry.challenges_en).toHaveLength(3);
      for (const c of entry.challenges_en) {
        expect(c.trim().length).toBeGreaterThan(8);
      }
      expect(entry.breadcrumb_en.length).toBeGreaterThanOrEqual(1);
      for (const crumb of entry.breadcrumb_en) {
        expect(crumb.label_en.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('every layer resolves through the ADR-001 → LOCATION_TYPES compat map', () => {
    for (const slug of CURATED_LOCALITY_SLUGS) {
      const entry = LOCALITY_CONTENT[slug];
      expect(
        localityLayer.safeParse(entry.layer).success,
        `unknown layer ${entry.layer} for ${slug}`,
      ).toBe(true);
      expect(localityLayerLabel(entry.layer).length).toBeGreaterThan(0);
    }
  });

  it('breadcrumb parent slug, when set, points at another curated slug', () => {
    for (const slug of CURATED_LOCALITY_SLUGS) {
      const entry = LOCALITY_CONTENT[slug];
      for (const crumb of entry.breadcrumb_en) {
        if (crumb.slug) {
          expect(
            LOCALITY_CONTENT[crumb.slug],
            `breadcrumb -> ${crumb.slug} not curated`,
          ).toBeDefined();
        }
      }
    }
  });

  it('getLocalityContent returns null for non-curated slug', () => {
    expect(getLocalityContent('not-a-real-locality')).toBeNull();
    expect(getLocalityContent('dharamshala')).not.toBeNull();
  });

  it('priority pilots are present', () => {
    const required = [
      'dharamshala',
      'mcleod-ganj',
      'bir',
      'auroville',
      'tiruvannamalai',
      'bengaluru-urban',
      'patdi-block',
      'guwahati',
      'shillong',
      'pune',
      'mumbai-suburban',
    ];
    for (const slug of required) {
      expect(LOCALITY_CONTENT[slug], `missing pilot ${slug}`).toBeDefined();
    }
  });
});
