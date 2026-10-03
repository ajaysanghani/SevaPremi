import { cn } from './lib/cn';

export type ProfileStrengthMeterProps = {
  /** Number of sections that currently carry content. */
  filled: number;
  /** Total trackable sections (grows as new sections ship — never hardcode 14). */
  total: number;
  className?: string;
};

/**
 * The Purpose & Contribution Profile UX spec's "quiet profile strength
 * indicator" — a thin progress bar + "N of M sections" text. Informational
 * only: no streaks, no nagging, owner-only (the caller decides visibility).
 */
export function ProfileStrengthMeter({ filled, total, className }: ProfileStrengthMeterProps) {
  if (total <= 0) return null;
  const pct = Math.max(0, Math.min(100, Math.round((filled / total) * 100)));

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div
        role="progressbar"
        aria-valuenow={filled}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-label="Profile strength"
        className="bg-surface-sunken h-1.5 w-24 shrink-0 overflow-hidden rounded-full"
      >
        <div
          className="bg-brand-600 h-full rounded-full transition-[width] motion-reduce:transition-none"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-ink-muted whitespace-nowrap text-xs">
        {filled} of {total} sections
      </p>
    </div>
  );
}
