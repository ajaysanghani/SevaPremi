import { describe, expect, it } from 'vitest';
import { SEVA_YATRA_CATEGORIES, allYatraTopicSlugs, yatraCount } from './taxonomy';

// Editorial-content tests — keep the SevaYatra taxonomy shape stable.
// Mirrors apps/web/lib/learn-and-grow/taxonomy.test.ts so contributors
// editing one taxonomy can lift the same assertions to the other.

describe('SevaYatra taxonomy', () => {
  it('has exactly 8 categories', () => {
    expect(SEVA_YATRA_CATEGORIES).toHaveLength(8);
  });

  it('every category has at least 12 yatras', () => {
    for (const cat of SEVA_YATRA_CATEGORIES) {
      expect(cat.topics.length, `${cat.slug} yatra count`).toBeGreaterThanOrEqual(12);
    }
  });

  it('total yatra count is around 120 (within ±15%)', () => {
    const total = yatraCount();
    expect(total).toBeGreaterThanOrEqual(100);
    expect(total).toBeLessThanOrEqual(140);
  });

  it('every category slug is unique kebab-case', () => {
    const slugs = SEVA_YATRA_CATEGORIES.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) {
      expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  it('every yatra slug is unique within its category and kebab-case', () => {
    for (const cat of SEVA_YATRA_CATEGORIES) {
      const slugs = cat.topics.map((t) => t.slug);
      expect(new Set(slugs).size, `${cat.slug} yatra uniqueness`).toBe(slugs.length);
      for (const s of slugs) {
        expect(s, `${cat.slug}/${s}`).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      }
    }
  });

  it('allYatraTopicSlugs returns category/topic composite slugs', () => {
    const composite = allYatraTopicSlugs();
    expect(composite.length).toBe(yatraCount());
    expect(new Set(composite).size).toBe(composite.length);
    for (const c of composite) {
      expect(c).toMatch(/^[a-z0-9-]+\/[a-z0-9-]+$/);
    }
  });

  it('every category has a non-empty label and blurb', () => {
    for (const cat of SEVA_YATRA_CATEGORIES) {
      expect(cat.label_en.length, `${cat.slug} label`).toBeGreaterThan(0);
      expect(cat.blurb_en.length, `${cat.slug} blurb`).toBeGreaterThan(20);
    }
  });

  it('every yatra has a non-empty English label', () => {
    for (const cat of SEVA_YATRA_CATEGORIES) {
      for (const t of cat.topics) {
        expect(t.label_en.length, `${cat.slug}/${t.slug}`).toBeGreaterThan(0);
      }
    }
  });
});
