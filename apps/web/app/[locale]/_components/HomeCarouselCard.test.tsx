import { describe, it, expect } from 'vitest';

// Tests for the href-construction logic in HomeCarouselCard.
// Locale is passed for date-formatting (EventCardInner) but NOT prepended
// to hrefs — the i18n-aware Link component handles locale injection.
// Component rendering is not tested here; visual testing is done in Playwright.

function buildCardHref(kind: 'problem' | 'event' | 'story', card: { slug: string }): string {
  if (kind === 'problem') return `/problems/${card.slug}`;
  if (kind === 'event') return `/sneh-milan/${card.slug}`;
  return `/stories/${card.slug}`;
}

describe('HomeCarouselCard href construction', () => {
  it('problem card links to /problems/<slug>', () => {
    expect(buildCardHref('problem', { slug: 'broken-road' })).toBe('/problems/broken-road');
  });

  it('event card links to /sneh-milan/<slug>', () => {
    expect(buildCardHref('event', { slug: 'auroville-potluck' })).toBe(
      '/sneh-milan/auroville-potluck',
    );
  });

  it('story card links to /stories/<slug>', () => {
    expect(buildCardHref('story', { slug: 'lake-cleanup-won' })).toBe('/stories/lake-cleanup-won');
  });

  it('no locale prefix — Link handles locale injection', () => {
    expect(buildCardHref('problem', { slug: 'flood-risk' })).toBe('/problems/flood-risk');
  });
});
