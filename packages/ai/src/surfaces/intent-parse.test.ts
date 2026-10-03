import { describe, it, expect } from 'vitest';
import { parseIntent, intentToProblemsHref } from './intent-parse';

describe('parseIntent', () => {
  it('returns empty when input is empty', () => {
    const r = parseIntent({ query: '' });
    expect(r).toEqual({ category: null, locality: null, query: '', matched: false });
  });

  it('detects waste category from English keyword', () => {
    const r = parseIntent({ query: 'garbage is piling up everywhere' });
    expect(r.category).toBe('waste');
    expect(r.matched).toBe(true);
  });

  it('detects waste category from Hindi transliteration', () => {
    const r = parseIntent({ query: 'kachra hatao' });
    expect(r.category).toBe('waste');
  });

  it('detects transport from pothole', () => {
    const r = parseIntent({ query: 'pothole on main road' });
    expect(r.category).toBe('transport');
  });

  it('detects locality with category in same query', () => {
    const r = parseIntent({ query: 'garbage piling near Bommanahalli school' });
    expect(r.category).toBe('waste');
    expect(r.locality).toBe('Bommanahalli');
  });

  it('prefers the longest locality match', () => {
    const r = parseIntent({ query: 'water shortage in patdi block' });
    expect(r.locality).toBe('Patdi Block');
  });

  it('returns null category when nothing matches', () => {
    const r = parseIntent({ query: 'pqrxyz fooooo' });
    expect(r.category).toBeNull();
    expect(r.locality).toBeNull();
    expect(r.matched).toBe(false);
  });

  it('still returns the raw query for free-text fallback', () => {
    const r = parseIntent({ query: 'weird thing happening' });
    expect(r.query).toBe('weird thing happening');
  });

  it('detects locality without a category', () => {
    const r = parseIntent({ query: 'auroville needs attention' });
    expect(r.locality).toBe('Auroville');
    expect(r.matched).toBe(true);
  });

  it('detects sanitation from open defecation', () => {
    const r = parseIntent({ query: 'open defecation near anganwadi' });
    expect(r.category).toBe('sanitation');
  });

  it('detects health from dengue', () => {
    const r = parseIntent({ query: 'dengue outbreak rising' });
    expect(r.category).toBe('health');
  });

  it('case-insensitive', () => {
    const r = parseIntent({ query: 'GARBAGE in KORAMANGALA' });
    expect(r.category).toBe('waste');
    expect(r.locality).toBe('Koramangala');
  });
});

describe('intentToProblemsHref', () => {
  it('returns bare problems URL when no matches', () => {
    const r = parseIntent({ query: '' });
    expect(intentToProblemsHref(r, 'en')).toBe('/en/problems');
  });

  it('includes category param when category matched', () => {
    const r = parseIntent({ query: 'garbage everywhere' });
    expect(intentToProblemsHref(r, 'en')).toBe('/en/problems?category=waste');
  });

  it('includes locality param when locality matched', () => {
    const r = parseIntent({ query: 'auroville' });
    expect(intentToProblemsHref(r, 'en')).toBe('/en/problems?locality=Auroville');
  });

  it('falls through to q param when nothing matched', () => {
    const r = parseIntent({ query: 'weird thing' });
    expect(intentToProblemsHref(r, 'en')).toBe('/en/problems?q=weird+thing');
  });

  it('omits locality=All India', () => {
    const r = parseIntent({ query: 'all india waste' });
    const href = intentToProblemsHref(r, 'en');
    expect(href).toContain('category=waste');
    expect(href).not.toContain('locality=All');
  });

  it('respects the locale prefix', () => {
    const r = parseIntent({ query: 'paani problem in bir' });
    expect(intentToProblemsHref(r, 'hi')).toBe('/hi/problems?category=water&locality=Bir');
  });
});
