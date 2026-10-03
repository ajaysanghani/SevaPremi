import { describe, it, expect } from 'vitest';
import {
  FEATURED_SOLUTION_BLUEPRINT,
  FEATURED_SOLUTION_CARDS,
  FEATURED_SOLUTION_RELATED_BLUEPRINT,
} from './featured-solution-content';

// Tests for the FeaturedSolution content data: hrefs and lang attributes.
// Component rendering is not tested here (no React Testing Library in this
// repo); visual testing is done in Playwright — see HomeCarouselCard.test.tsx
// for the same pattern.

describe('FeaturedSolution content', () => {
  it('has exactly two audience cards: adult (18+) and kids (under 18)', () => {
    expect(FEATURED_SOLUTION_CARDS.map((c) => c.key)).toEqual(['adult', 'kids']);
  });

  it('the adult card links to /smart-human', () => {
    const adult = FEATURED_SOLUTION_CARDS.find((c) => c.key === 'adult');
    expect(adult?.href).toBe('/smart-human');
  });

  it('the kids card links to /kids-zero-mobile-phone', () => {
    const kids = FEATURED_SOLUTION_CARDS.find((c) => c.key === 'kids');
    expect(kids?.href).toBe('/kids-zero-mobile-phone');
  });

  it('the adult card carries HI/MR/GU language links with matching lang attributes', () => {
    const adult = FEATURED_SOLUTION_CARDS.find((c) => c.key === 'adult');
    expect(adult?.languageLinks).toEqual([
      { label: 'हिंदी', href: '/smart-manav', lang: 'hi' },
      { label: 'मराठी', href: '/smart-manoos', lang: 'mr' },
      { label: 'ગુજરાતી', href: '/smart-manas', lang: 'gu' },
    ]);
  });

  it('the kids card has no language links (Slice D deferred)', () => {
    const kids = FEATURED_SOLUTION_CARDS.find((c) => c.key === 'kids');
    expect(kids?.languageLinks).toBeUndefined();
  });

  it('links to the screen-dependency-reset blueprint', () => {
    expect(FEATURED_SOLUTION_BLUEPRINT.href).toBe('/solution-blueprints/screen-dependency-reset');
  });

  it('links to the digital-fraud-shield blueprint', () => {
    expect(FEATURED_SOLUTION_RELATED_BLUEPRINT.href).toBe(
      '/solution-blueprints/digital-fraud-shield',
    );
  });

  it('every card and blueprint href is an in-app path (no locale prefix, no external domain)', () => {
    const hrefs = [
      ...FEATURED_SOLUTION_CARDS.map((c) => c.href),
      ...FEATURED_SOLUTION_CARDS.flatMap((c) => c.languageLinks?.map((l) => l.href) ?? []),
      FEATURED_SOLUTION_BLUEPRINT.href,
      FEATURED_SOLUTION_RELATED_BLUEPRINT.href,
    ];
    for (const href of hrefs) {
      expect(href.startsWith('/')).toBe(true);
      expect(href.startsWith('//')).toBe(false);
      expect(href).not.toMatch(/^\/(en|hi|mr|gu)\//);
    }
  });
});
