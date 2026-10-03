'use client';

import { Eye, EyeOff } from 'lucide-react';
import { cn } from './lib/cn';

export type VisibilityToggleProps = {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Visible text label — never icon-only (HR9). */
  label?: string;
  disabled?: boolean;
  className?: string;
};

/**
 * The per-section "Show on profile" switch from the Purpose & Contribution
 * Profile UX spec: a labelled `role="switch"` with eye/eye-off state, 44px
 * target, 4.5:1 contrast in both states. Dumb — the caller persists the value.
 */
export function VisibilityToggle({
  checked,
  onChange,
  label = 'Show on profile',
  disabled = false,
  className,
}: VisibilityToggleProps) {
  const Icon = checked ? Eye : EyeOff;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'text-ink hover:bg-surface-sunken inline-flex min-h-[44px] items-center gap-2 rounded-full px-2.5 py-1.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
    >
      <Icon size={15} className="text-ink-muted shrink-0" aria-hidden="true" />
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
          checked ? 'bg-brand-600' : 'bg-surface-sunken ring-border ring-1 ring-inset',
        )}
      >
        <span
          className={cn(
            'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform motion-reduce:transition-none',
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]',
          )}
        />
      </span>
    </button>
  );
}
