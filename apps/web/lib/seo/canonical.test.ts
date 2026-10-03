import { describe, it, expect } from 'vitest';
import { SITE_URL, canonicalPath, canonicalUrl, alternatesFor } from './canonical';

describe('canonicalPath', () => {
  it('returns a bare, un-prefixed path for the default locale', () => {
    expect(canonicalPath('en', '/problems')).toBe('/problems');
    expect(canonicalPath('en', '/solution-blueprints/clean-water')).toBe(
      '/solution-blueprints/clean-water',
    );
  });

  it('maps the home path to "/" for the default locale', () => {
    expect(canonicalPath('en', '/')).toBe('/');
    expect(canonicalPath('en', '')).toBe('/');
  });

  it('keeps the /xx prefix for a non-default locale', () => {
    expect(canonicalPath('hi', '/problems')).toBe('/hi/problems');
    expect(canonicalPath('hi', '/')).toBe('/hi');
  });

  it('never emits "/en" for any input', () => {
    for (const path of ['/', '', '/problems', '/stories/x', '/action-circles/y']) {
      expect(canonicalPath('en', path)).not.toContain('/en');
    }
  });
});

describe('canonicalUrl', () => {
  it('builds an absolute URL on the www host with no /en segment', () => {
    expect(canonicalUrl('en', '/explore')).toBe(`${SITE_URL}/explore`);
    expect(canonicalUrl('en', '/explore')).not.toContain('/en/');
  });

  it('resolves the www host by default (never the redirecting apex)', () => {
    // In test/CI NEXT_PUBLIC_SITE_URL is unset, so this exercises the fallback.
    if (!process.env.NEXT_PUBLIC_SITE_URL) {
      expect(SITE_URL).toBe('https://www.sevapremi.com');
    }
    expect(SITE_URL).not.toBe('https://sevapremi.com');
  });
});

describe('alternatesFor', () => {
  it('emits a bare canonical for the default locale', () => {
    expect(alternatesFor('en', '/problems')?.canonical).toBe('/problems');
  });

  it('emits an hreflang map with no /en anywhere', () => {
    const alt = alternatesFor('en', '/stories');
    const languages = alt?.languages as Record<string, string>;
    expect(languages['en-IN']).toBe('/stories');
    expect(languages['x-default']).toBe('/stories');
    for (const value of Object.values(languages)) {
      expect(value).not.toContain('/en');
    }
  });

  it('keeps the prefix on the canonical for a non-default locale', () => {
    expect(alternatesFor('hi', '/problems')?.canonical).toBe('/hi/problems');
  });
});
