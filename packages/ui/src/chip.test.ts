import { describe, it, expect } from 'vitest';
import { chipVariants } from './chip';

describe('chipVariants', () => {
  it('keeps the shared pill shape across tones', () => {
    expect(chipVariants({ tone: 'waste' })).toContain('rounded-full');
    expect(chipVariants({ tone: 'waste' })).toContain('uppercase');
  });

  it('maps each problem category to its colour pair', () => {
    expect(chipVariants({ tone: 'waste' })).toContain('bg-amber-100');
    expect(chipVariants({ tone: 'water' })).toContain('bg-blue-100');
    expect(chipVariants({ tone: 'governance' })).toContain('bg-indigo-100');
    expect(chipVariants({ tone: 'other' })).toContain('bg-gray-100');
  });

  it('covers the semantic tones', () => {
    expect(chipVariants({ tone: 'role' })).toContain('bg-brand-50');
    expect(chipVariants({ tone: 'success' })).toContain('text-success');
    expect(chipVariants({ tone: 'cta' })).toContain('text-sevapremi-indigoDeep');
  });

  it('label tone carries sentence-case overrides', () => {
    expect(chipVariants({ tone: 'label' })).toContain('normal-case');
    expect(chipVariants({ tone: 'label' })).toContain('tracking-normal');
  });

  it('snapshot of the tone map is stable', () => {
    const tones = [
      'waste',
      'water',
      'sanitation',
      'health',
      'education',
      'public_safety',
      'transport',
      'energy',
      'housing',
      'livelihood',
      'environment',
      'women_safety',
      'child_welfare',
      'governance',
      'other',
      'role',
      'success',
      'failure',
      'interim',
      'cta',
      'neutral',
      'label',
    ] as const;
    const map = Object.fromEntries(tones.map((tone) => [tone, chipVariants({ tone })]));
    expect(map).toMatchSnapshot();
  });
});
