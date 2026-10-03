import { describe, expect, it } from 'vitest';
import { LEARN_AND_GROW_CATEGORIES, allLearnTopicSlugs, learnTopicCount } from './taxonomy';

// Editorial-content tests — keep the Learn and Grow taxonomy shape stable.
// If a category or topic is added or renamed, the counts and uniqueness
// checks below catch typos and accidental duplicates before they ship.

describe('Learn and Grow taxonomy', () => {
  it('has exactly 10 categories', () => {
    expect(LEARN_AND_GROW_CATEGORIES).toHaveLength(10);
  });

  it('every category has at least 15 topics', () => {
    for (const cat of LEARN_AND_GROW_CATEGORIES) {
      expect(cat.topics.length, `${cat.slug} topic count`).toBeGreaterThanOrEqual(15);
    }
  });

  it('total topic count is around 200 (within ±10%)', () => {
    const total = learnTopicCount();
    expect(total).toBeGreaterThanOrEqual(180);
    expect(total).toBeLessThanOrEqual(220);
  });

  it('every category slug is unique kebab-case', () => {
    const slugs = LEARN_AND_GROW_CATEGORIES.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) {
      expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  it('every topic slug is unique within its category and kebab-case', () => {
    for (const cat of LEARN_AND_GROW_CATEGORIES) {
      const slugs = cat.topics.map((t) => t.slug);
      expect(new Set(slugs).size, `${cat.slug} topic uniqueness`).toBe(slugs.length);
      for (const s of slugs) {
        expect(s, `${cat.slug}/${s}`).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      }
    }
  });

  it('allLearnTopicSlugs returns category/topic composite slugs', () => {
    const composite = allLearnTopicSlugs();
    expect(composite.length).toBe(learnTopicCount());
    expect(new Set(composite).size).toBe(composite.length);
    // every entry shaped "category-slug/topic-slug"
    for (const c of composite) {
      expect(c).toMatch(/^[a-z0-9-]+\/[a-z0-9-]+$/);
    }
  });

  it('every category has a non-empty label and blurb', () => {
    for (const cat of LEARN_AND_GROW_CATEGORIES) {
      expect(cat.label_en.length, `${cat.slug} label`).toBeGreaterThan(0);
      expect(cat.blurb_en.length, `${cat.slug} blurb`).toBeGreaterThan(20);
    }
  });

  it('every topic has a non-empty English label', () => {
    for (const cat of LEARN_AND_GROW_CATEGORIES) {
      for (const t of cat.topics) {
        expect(t.label_en.length, `${cat.slug}/${t.slug}`).toBeGreaterThan(0);
      }
    }
  });
});
