import { describe, it, expect } from 'vitest';
import {
  buildTagDefinedTermJsonLd,
  buildTagDefinedTermSetJsonLd,
  jsonLdScript,
} from './tag-jsonld';

describe('buildTagDefinedTermJsonLd', () => {
  it('emits a Schema.org DefinedTerm for the tag', () => {
    const json = buildTagDefinedTermJsonLd({
      slug: 'food',
      label: 'Food',
      description: 'Food security in India spans...',
      category: 'food',
      locale: 'en',
    });
    expect(json['@context']).toBe('https://schema.org');
    expect(json['@type']).toBe('DefinedTerm');
    expect(json.termCode).toBe('food');
    expect(json.name).toBe('Food');
    expect(json.inDefinedTermSet).toContain('/en/tags');
    expect(json.url).toContain('/en/tags/food');
  });

  it('omits description when null', () => {
    const json = buildTagDefinedTermJsonLd({
      slug: 'foo',
      label: 'Foo',
      description: null,
      category: null,
      locale: 'en',
    });
    expect('description' in json).toBe(false);
  });
});

describe('buildTagDefinedTermSetJsonLd', () => {
  it('emits a DefinedTermSet listing every tag', () => {
    const json = buildTagDefinedTermSetJsonLd('en', [
      { slug: 'food', label: 'Food' },
      { slug: 'water', label: 'Water' },
    ]);
    expect(json['@type']).toBe('DefinedTermSet');
    const list = json.hasDefinedTerm as Array<Record<string, unknown>>;
    expect(list).toHaveLength(2);
    expect(list[0].termCode).toBe('food');
  });
});

describe('jsonLdScript', () => {
  it('escapes < to prevent script-tag breakout', () => {
    const out = jsonLdScript({ x: '<script>alert(1)</script>' });
    expect(out).not.toContain('</script>');
    expect(out).toContain('\\u003c');
  });
});
