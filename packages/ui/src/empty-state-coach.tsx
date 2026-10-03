'use client';

import { buttonVariants } from './button';
import { cn } from './lib/cn';

export type EmptyStateCoachProps = {
  message: string;
  ctaLabel?: string;
  ctaHref?: string;
  /** Renders the CTA as a button instead of a link — e.g. to open an inline picker. */
  onCtaClick?: () => void;
  /** §11-1: pages that already carry a solid primary pass 'outline' here. */
  ctaVariant?: 'solid' | 'outline';
};

export function EmptyStateCoach({
  message,
  ctaLabel,
  ctaHref,
  onCtaClick,
  ctaVariant = 'solid',
}: EmptyStateCoachProps) {
  const ctaClass = cn(buttonVariants({ variant: ctaVariant, tone: 'primary', size: 'md' }));
  return (
    <div className="border-border bg-surface-sunken flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-8 text-center">
      <p className="text-ink-muted text-sm">{message}</p>
      {ctaLabel && onCtaClick ? (
        <button type="button" onClick={onCtaClick} className={ctaClass}>
          {ctaLabel}
        </button>
      ) : ctaLabel && ctaHref ? (
        <a href={ctaHref} className={ctaClass}>
          {ctaLabel}
        </a>
      ) : null}
    </div>
  );
}
