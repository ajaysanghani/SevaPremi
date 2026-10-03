import { describe, it, expect } from 'vitest';
import { buttonVariants } from './button';

describe('buttonVariants', () => {
  it('defaults to solid × primary × md', () => {
    const cls = buttonVariants();
    expect(cls).toContain('bg-brand-700');
    expect(cls).toContain('rounded-full');
    expect(cls).toContain('min-h-[44px]');
  });

  it('maps every solid tone to its fill', () => {
    expect(buttonVariants({ tone: 'terracotta' })).toContain('bg-terracotta-700');
    expect(buttonVariants({ tone: 'saffron' })).toContain('bg-saffron-700');
    expect(buttonVariants({ tone: 'indigo' })).toContain('bg-sevapremi-indigoDeep');
    expect(buttonVariants({ tone: 'success' })).toContain('bg-success');
    expect(buttonVariants({ tone: 'danger' })).toContain('bg-danger');
  });

  it('outline variant drops the white fill and adds a ring', () => {
    const cls = buttonVariants({ variant: 'outline', tone: 'primary' });
    expect(cls).toContain('ring-1');
    expect(cls).toContain('text-brand-800');
    expect(cls).not.toContain('text-white');
  });

  it('snapshot of the full (variant × tone) matrix is stable', () => {
    const variants = ['solid', 'outline', 'ghost', 'link'] as const;
    const tones = ['primary', 'terracotta', 'saffron', 'indigo', 'success', 'danger'] as const;
    const matrix = Object.fromEntries(
      variants.flatMap((variant) =>
        tones.map((tone) => [`${variant}/${tone}`, buttonVariants({ variant, tone })]),
      ),
    );
    expect(matrix).toMatchSnapshot();
  });
});
