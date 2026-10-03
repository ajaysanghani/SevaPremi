import { describe, it, expect } from 'vitest';

import { validateNext } from './next';

describe('validateNext', () => {
  it('returns undefined when next is undefined', () => {
    expect(validateNext(undefined)).toBeUndefined();
  });

  it('accepts a valid locale-prefixed same-origin path', () => {
    expect(validateNext('/en/problems/foo')).toBe('/en/problems/foo');
    expect(validateNext('/hi/solution-blueprints/bar-baz')).toBe('/hi/solution-blueprints/bar-baz');
    expect(validateNext('/en')).toBe('/en');
  });

  it('rejects absolute URLs with ://', () => {
    expect(validateNext('https://evil.com/foo')).toBeUndefined();
    expect(validateNext('http://evil.com')).toBeUndefined();
  });

  it('rejects javascript: URIs', () => {
    expect(validateNext('javascript:alert(1)')).toBeUndefined();
  });

  it('rejects paths with backslash', () => {
    expect(validateNext('/en\\problems')).toBeUndefined();
  });

  it('rejects protocol-relative URLs', () => {
    expect(validateNext('//evil.com')).toBeUndefined();
  });

  it('rejects paths without locale prefix', () => {
    expect(validateNext('/problems/foo')).toBeUndefined();
    expect(validateNext('/')).toBeUndefined();
    expect(validateNext('/EN/problems')).toBeUndefined();
  });

  it('rejects paths with numbers as locale', () => {
    expect(validateNext('/12/problems')).toBeUndefined();
  });
});
