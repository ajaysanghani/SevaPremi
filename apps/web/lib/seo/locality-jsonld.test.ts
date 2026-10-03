import { describe, it, expect } from 'vitest';
import { buildLocalityPlaceJsonLd, buildLocalityBreadcrumbJsonLd } from './locality-jsonld';

const sample = {
  slug: 'mcleod-ganj',
  label: 'McLeod Ganj',
  description: 'Upper Dharamshala suburb.',
  layer: 'locality',
  breadcrumb: [
    { label: 'Dharamshala', slug: 'dharamshala' },
    { label: 'Kangra district', slug: null },
    { label: 'Himachal Pradesh', slug: null },
    { label: 'India', slug: null },
  ],
  locale: 'en',
};

describe('buildLocalityPlaceJsonLd', () => {
  it('emits a Schema.org Place with @id and url', () => {
    const json = buildLocalityPlaceJsonLd(sample);
    expect(json['@type']).toBe('Place');
    expect(json['@id']).toContain('/en/localities/mcleod-ganj');
    expect(json.name).toBe('McLeod Ganj');
    expect(json.description).toBe('Upper Dharamshala suburb.');
  });

  it('records the layer as additionalProperty', () => {
    const json = buildLocalityPlaceJsonLd(sample);
    expect(json.additionalProperty).toEqual({
      '@type': 'PropertyValue',
      name: 'layer',
      value: 'locality',
    });
  });

  it('serialises containedInPlace from the breadcrumb', () => {
    const json = buildLocalityPlaceJsonLd(sample);
    const contained = json.containedInPlace as Array<Record<string, unknown>>;
    expect(contained).toHaveLength(4);
    expect(contained[0]).toEqual({
      '@type': 'Place',
      name: 'Dharamshala',
      url: expect.stringContaining('/en/localities/dharamshala'),
    });
    expect(contained[1]).toEqual({ '@type': 'Place', name: 'Kangra district' });
  });
});

describe('buildLocalityBreadcrumbJsonLd', () => {
  it('starts with the localities index and ends with the current locality', () => {
    const json = buildLocalityBreadcrumbJsonLd(sample);
    const items = json.itemListElement as Array<Record<string, unknown>>;
    expect(items[0].name).toBe('Localities');
    expect(items[items.length - 1].name).toBe('McLeod Ganj');
    items.forEach((item, idx) => {
      expect(item.position).toBe(idx + 1);
    });
  });
});
