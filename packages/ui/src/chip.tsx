import { forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './lib/cn';

/**
 * Small pill label. The `tone` map is the single home for category colours
 * (ported from the homepage CATEGORY_COLORS), solver-role, story-kind, and the
 * indigo CTA pill. Icons/text are passed as children.
 */
export const chipVariants = cva(
  'inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wider',
  {
    variants: {
      tone: {
        // ── Problem categories ───────────────────────────────────────
        waste: 'bg-amber-100 text-amber-800',
        water: 'bg-blue-100 text-blue-800',
        sanitation: 'bg-teal-100 text-teal-800',
        health: 'bg-red-100 text-red-800',
        education: 'bg-purple-100 text-purple-800',
        public_safety: 'bg-orange-100 text-orange-800',
        transport: 'bg-slate-100 text-slate-800',
        energy: 'bg-yellow-100 text-yellow-800',
        housing: 'bg-lime-100 text-lime-800',
        livelihood: 'bg-success/10 text-success',
        environment: 'bg-green-100 text-green-800',
        women_safety: 'bg-pink-100 text-pink-800',
        child_welfare: 'bg-violet-100 text-violet-800',
        governance: 'bg-indigo-100 text-indigo-800',
        other: 'bg-gray-100 text-gray-800',
        // ── Semantic ─────────────────────────────────────────────────
        role: 'bg-brand-50 text-brand-800',
        success: 'bg-success/10 text-success',
        // 700-step text on *-50 tints — AA at chip size (design-language §5.3).
        failure: 'bg-red-50 text-red-700',
        interim: 'bg-amber-50 text-amber-700',
        cta: 'bg-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep',
        neutral: 'bg-surface-sunken text-ink-muted',
        // Sentence-case label — cn() resolves normal-case over the base uppercase.
        label: 'bg-surface-sunken text-ink normal-case tracking-normal',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

/** Tone keys that correspond to a problem category. */
export type CategoryChipTone =
  | 'waste'
  | 'water'
  | 'sanitation'
  | 'health'
  | 'education'
  | 'public_safety'
  | 'transport'
  | 'energy'
  | 'housing'
  | 'livelihood'
  | 'environment'
  | 'women_safety'
  | 'child_welfare'
  | 'governance'
  | 'other';

/** Runtime list of category tones — mirror of the CategoryChipTone union. */
export const CATEGORY_CHIP_TONES: readonly CategoryChipTone[] = [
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
];

/** Narrow an arbitrary category slug to a known chip tone, falling back to `other`. */
export function toCategoryChipTone(value: string): CategoryChipTone {
  return (CATEGORY_CHIP_TONES as readonly string[]).includes(value)
    ? (value as CategoryChipTone)
    : 'other';
}

export type ChipProps = React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof chipVariants>;

export const Chip = forwardRef<HTMLSpanElement, ChipProps>(function Chip(
  { className, tone, ...props },
  ref,
) {
  return <span ref={ref} className={cn(chipVariants({ tone }), className)} {...props} />;
});
