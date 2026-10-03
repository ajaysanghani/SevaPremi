import { describe, it, expect } from 'vitest';
import {
  PAGE_LANGUAGES,
  PAGE_LANGUAGE_GROUPS,
  groupPages,
  hreflangFor,
  pageLanguageFor,
  pageLanguageGroupFor,
} from './page-language';

describe('pageLanguageFor', () => {
  it.each([
    ['/smart-manav', 'hi'],
    ['/pratigya', 'hi'],
    ['/smart-manoos', 'mr'],
    ['/pratidnya', 'mr'],
    ['/smart-manas', 'gu'],
    ['/pratigna', 'gu'],
  ] as const)('marks %s as %s, with or without a locale prefix or trailing slash', (path, lang) => {
    expect(pageLanguageFor(path)).toBe(lang);
    expect(pageLanguageFor(`/en${path}`)).toBe(lang);
    expect(pageLanguageFor(`${path}/`)).toBe(lang);
  });

  it('defaults everything else to English', () => {
    expect(pageLanguageFor('/smart-human')).toBe('en');
    expect(pageLanguageFor('/pledge')).toBe('en');
    expect(pageLanguageFor('/')).toBe('en');
    expect(pageLanguageFor('/english')).toBe('en');
    expect(pageLanguageFor('/pratigya-extra')).toBe('en');
    expect(pageLanguageFor('/smart-manas/x')).toBe('en');
    expect(pageLanguageFor(null)).toBe('en');
  });
});

describe('language groups', () => {
  it('every group has every language, and no path is registered twice', () => {
    const all = PAGE_LANGUAGE_GROUPS.flatMap((g) => groupPages(g));
    for (const group of PAGE_LANGUAGE_GROUPS) {
      expect(groupPages(group).map((p) => p.lang)).toEqual([...PAGE_LANGUAGES]);
    }
    expect(new Set(all.map((p) => p.path)).size).toBe(all.length);
  });

  it('each page of a group resolves to the same group', () => {
    for (const group of PAGE_LANGUAGE_GROUPS) {
      for (const { path } of groupPages(group)) expect(pageLanguageGroupFor(path)).toBe(group);
    }
    expect(pageLanguageGroupFor('/be-a-seva-mentor')).toBeUndefined();
  });

  it('hreflang lists all four languages, English as x-default', () => {
    expect(hreflangFor(pageLanguageGroupFor('/pratigna')!)).toEqual({
      'en-IN': '/pledge',
      'hi-IN': '/pratigya',
      'mr-IN': '/pratidnya',
      'gu-IN': '/pratigna',
      'x-default': '/pledge',
    });
    expect(hreflangFor(pageLanguageGroupFor('/smart-manoos')!)).toEqual({
      'en-IN': '/smart-human',
      'hi-IN': '/smart-manav',
      'mr-IN': '/smart-manoos',
      'gu-IN': '/smart-manas',
      'x-default': '/smart-human',
    });
  });
});
