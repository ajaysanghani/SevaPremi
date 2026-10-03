import { describe, expect, it } from 'vitest';
import { getCtas } from './registry';

describe('CTA registry — person / organization entity types', () => {
  it('returns universal person CTAs regardless of persona', () => {
    const ctas = getCtas('person', []);
    expect(ctas.map((c) => c.action)).toEqual(['follow', 'affiliate:invite', 'reaction:share']);
    expect(ctas[0].primary).toBe(true);
  });

  it('person CTAs are stable across persona sets (no badge-gated leakage yet)', () => {
    const anon = getCtas('person', []);
    const expert = getCtas('person', ['expert']);
    expect(expert).toEqual(anon);
  });

  it('returns universal organization CTAs', () => {
    const ctas = getCtas('organization', []);
    expect(ctas.map((c) => c.action)).toEqual(['follow', 'reaction:share']);
  });

  it('primary CTA always sorts first', () => {
    for (const entity of ['person', 'organization'] as const) {
      const ctas = getCtas(entity, ['sevapremi']);
      expect(ctas[0].primary).toBe(true);
    }
  });
});
