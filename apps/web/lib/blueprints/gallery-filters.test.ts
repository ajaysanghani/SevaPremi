import { describe, it, expect } from 'vitest';
import {
  lensQuery,
  parseGalleryFilters,
  galleryPreserveParams,
  hasActiveFacets,
} from './gallery-filters';

describe('parseGalleryFilters', () => {
  it('defaults to popular sort and no facets when empty', () => {
    expect(parseGalleryFilters({})).toEqual({
      sort: 'popular',
      price: undefined,
      verified: false,
      hasCircles: false,
      problem: undefined,
    });
  });

  it('parses each facet from query params', () => {
    expect(
      parseGalleryFilters({
        sort: 'new',
        price: 'paid',
        verified: 'verified',
        circles: 'with-circles',
        problem: 'broken-road',
      }),
    ).toEqual({
      sort: 'new',
      price: 'paid',
      verified: true,
      hasCircles: true,
      problem: 'broken-road',
    });
  });

  it('drops invalid sort/price values back to defaults', () => {
    const f = parseGalleryFilters({
      sort: 'bogus',
      price: 'cheap',
      verified: 'nope',
      circles: 'x',
    });
    expect(f.sort).toBe('popular');
    expect(f.price).toBeUndefined();
    expect(f.verified).toBe(false);
    expect(f.hasCircles).toBe(false);
  });

  it('takes the first value when a param repeats', () => {
    expect(parseGalleryFilters({ sort: ['new', 'popular'] }).sort).toBe('new');
  });
});

describe('galleryPreserveParams', () => {
  it('round-trips through parse', () => {
    const f = parseGalleryFilters({
      sort: 'new',
      price: 'free',
      verified: 'verified',
      circles: 'with-circles',
    });
    const preserved = galleryPreserveParams(f);
    expect(preserved).toEqual({
      sort: 'new',
      price: 'free',
      verified: 'verified',
      circles: 'with-circles',
      problem: undefined,
    });
  });

  it('omits inactive boolean facets (so the URL stays clean)', () => {
    const preserved = galleryPreserveParams(parseGalleryFilters({}));
    expect(preserved.verified).toBeUndefined();
    expect(preserved.circles).toBeUndefined();
  });
});

describe('hasActiveFacets', () => {
  it('is false for a default (sort-only) view', () => {
    expect(hasActiveFacets(parseGalleryFilters({}))).toBe(false);
  });
  it('is false when only sort changes', () => {
    expect(hasActiveFacets(parseGalleryFilters({ sort: 'new' }))).toBe(false);
  });
  it('is true when a discovery facet is active', () => {
    expect(hasActiveFacets(parseGalleryFilters({ verified: 'verified' }))).toBe(true);
    expect(hasActiveFacets(parseGalleryFilters({ price: 'free' }))).toBe(true);
    expect(hasActiveFacets(parseGalleryFilters({ circles: 'with-circles' }))).toBe(true);
  });
});

describe('participation facets (P4.17)', () => {
  it('parses valid age and place values', () => {
    const f = parseGalleryFilters({ age: 'seniors', place: 'village' });
    expect(f.age).toBe('seniors');
    expect(f.place).toBe('village');
  });

  it('drops unknown values rather than passing them to the query', () => {
    const f = parseGalleryFilters({ age: 'toddlers', place: 'mega-metro' });
    expect(f.age).toBeUndefined();
    expect(f.place).toBeUndefined();
  });

  it('rejects the retired 8-value settlement vocabulary', () => {
    for (const old of ['Mega Metro', 'Large Village', 'Small Village', 'metro']) {
      expect(parseGalleryFilters({ place: old }).place).toBeUndefined();
    }
  });

  it('counts age and place as active facets', () => {
    expect(hasActiveFacets(parseGalleryFilters({ age: 'kids' }))).toBe(true);
    expect(hasActiveFacets(parseGalleryFilters({ place: 'town' }))).toBe(true);
  });

  it('preserves both across FilterRail links so they compose', () => {
    const p = galleryPreserveParams(parseGalleryFilters({ age: 'youth', place: 'small-city' }));
    expect(p.age).toBe('youth');
    expect(p.place).toBe('small-city');
  });

  it('lensQuery carries the selection onto the blueprint page', () => {
    expect(lensQuery(parseGalleryFilters({ age: 'youth', place: 'village' }))).toBe(
      '?age=youth&place=village',
    );
    expect(lensQuery(parseGalleryFilters({ age: 'youth' }))).toBe('?age=youth');
    // No selection must not append a bare "?" to every card href.
    expect(lensQuery(parseGalleryFilters({}))).toBe('');
  });
});
