import { describe, it, expect } from 'vitest';
import { classifyPath, stripLocale } from './config';
import { PAGE_LANGUAGE_GROUPS, groupPages } from '@/lib/page-language';

describe('stripLocale', () => {
  it('strips a known locale prefix', () => {
    expect(stripLocale('/en/tags/water')).toBe('tags/water');
    expect(stripLocale('/en')).toBe('');
    expect(stripLocale('/')).toBe('');
  });
  it('leaves non-locale paths intact', () => {
    expect(stripLocale('/tags/water')).toBe('tags/water');
  });
});

describe('classifyPath — page classes', () => {
  it('hub detail → hub, index → directory', () => {
    expect(classifyPath('/en/localities/auroville')).toEqual({ exempt: false, pageClass: 'hub' });
    expect(classifyPath('/en/tags/water')).toEqual({ exempt: false, pageClass: 'hub' });
    expect(classifyPath('/en/categories/environment')).toEqual({
      exempt: false,
      pageClass: 'hub',
    });
    expect(classifyPath('/en/localities')).toEqual({ exempt: false, pageClass: 'directory' });
  });

  it('profile', () => {
    expect(classifyPath('/en/u/ajay')).toEqual({ exempt: false, pageClass: 'profile' });
  });

  it('content detail vs directory', () => {
    expect(classifyPath('/en/problems/broken-streetlight')).toEqual({
      exempt: false,
      pageClass: 'content',
    });
    expect(classifyPath('/en/problems')).toEqual({ exempt: false, pageClass: 'directory' });
    expect(classifyPath('/en/stories/a-win')).toEqual({ exempt: false, pageClass: 'content' });
  });

  it('action + event', () => {
    expect(classifyPath('/en/action-circles/clean-lake')).toEqual({
      exempt: false,
      pageClass: 'action',
    });
    expect(classifyPath('/en/missions/x')).toEqual({ exempt: false, pageClass: 'action' });
    expect(classifyPath('/en/sneh-milan/meetup-1')).toEqual({
      exempt: false,
      pageClass: 'event',
    });
  });

  it('directory-only routes', () => {
    expect(classifyPath('/en/members')).toEqual({ exempt: false, pageClass: 'directory' });
    expect(classifyPath('/en/organizations')).toEqual({ exempt: false, pageClass: 'directory' });
  });
});

describe('classifyPath — exempt', () => {
  it('home is exempt', () => {
    expect(classifyPath('/en')).toEqual({ exempt: true, pageClass: null });
    expect(classifyPath('/')).toEqual({ exempt: true, pageClass: null });
  });

  it('every shareable deck and pledge page, in every language, is exempt', () => {
    const paths = PAGE_LANGUAGE_GROUPS.flatMap((g) => groupPages(g).map((p) => p.path));
    expect(paths).toHaveLength(8);
    for (const p of paths.flatMap((path) => [path, `/en${path}`])) {
      expect(classifyPath(p), p).toEqual({ exempt: true, pageClass: null });
    }
  });

  it('conversion / auth / admin / legal are exempt', () => {
    for (const p of [
      '/en/dashboard',
      '/en/membership',
      '/en/membership/success',
      '/en/login',
      '/en/admin/settings',
      '/en/help',
      '/en/privacy',
      '/en/limit-reached',
    ]) {
      expect(classifyPath(p).exempt).toBe(true);
    }
  });

  it('settings-driven exempt paths extend the static set', () => {
    expect(classifyPath('/en/experimental/x', ['/experimental']).exempt).toBe(true);
  });

  it('unknown routes are neither exempt nor counted', () => {
    expect(classifyPath('/en/some-random-marketing-page')).toEqual({
      exempt: false,
      pageClass: null,
    });
  });
});
