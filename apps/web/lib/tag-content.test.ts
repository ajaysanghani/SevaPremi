import { describe, it, expect } from 'vitest';
import { TAG_VOCABULARY } from '@sevapremi/validators';
import { TAG_CONTENT, getTagContent, CURATED_TAG_SLUGS } from './tag-content';

describe('TAG_CONTENT', () => {
  it('has an entry for every active canonical tag in TAG_VOCABULARY', () => {
    for (const slug of TAG_VOCABULARY) {
      expect(TAG_CONTENT[slug], `missing entry for ${slug}`).toBeDefined();
    }
  });

  it('every entry has a label, a description, and exactly 3 challenges', () => {
    for (const slug of TAG_VOCABULARY) {
      const entry = TAG_CONTENT[slug];
      expect(entry.label_en.trim().length).toBeGreaterThan(0);
      expect(entry.description_en.trim().length).toBeGreaterThan(60);
      expect(entry.challenges_en).toHaveLength(3);
      for (const c of entry.challenges_en) {
        expect(c.trim().length).toBeGreaterThan(8);
      }
    }
  });

  it('description is under 400 characters (founder-grade brevity)', () => {
    for (const slug of TAG_VOCABULARY) {
      const entry = TAG_CONTENT[slug];
      expect(entry.description_en.length, `description for ${slug} too long`).toBeLessThan(400);
    }
  });

  it('CURATED_TAG_SLUGS matches TAG_VOCABULARY', () => {
    expect(CURATED_TAG_SLUGS).toEqual(TAG_VOCABULARY);
  });

  it('getTagContent returns null for non-curated slug', () => {
    expect(getTagContent('not-a-real-tag')).toBeNull();
    expect(getTagContent('water')).not.toBeNull();
  });
});
