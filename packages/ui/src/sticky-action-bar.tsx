'use client';

import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { buttonVariants } from './button';
import { cn } from './lib/cn';

export type StickyActionBarProps = {
  children?: ReactNode;
  variant?: 'default' | 'anon';
  /** anon variant: label for the sign-in CTA */
  signInLabel?: string;
  /** anon variant: href for the sign-in CTA */
  signInHref?: string;
  /** anon variant: callback when the sign-in CTA is clicked (analytics) */
  onSignInClick?: () => void;
  /** anon variant: callback when the user dismisses the bar */
  onDismiss?: () => void;
  /** Extra classes — e.g. a bottom offset so the bar sits above a global tab bar. */
  className?: string;
};

// Sits above the global mobile tab bar (MobileBottomBar — fixed bottom-0, h-14,
// rendered on every route) so the action bar is never hidden behind it. The
// safe-area inset keeps it clear of the home indicator on notched phones.
const shell =
  'fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 border-t border-border bg-surface-raised/95 px-4 py-3 backdrop-blur-sm md:hidden';

export function StickyActionBar({
  children,
  variant = 'default',
  signInLabel,
  signInHref,
  onSignInClick,
  onDismiss,
  className,
}: StickyActionBarProps) {
  if (variant === 'anon') {
    return (
      <div
        className={cn(shell, 'justify-between', className)}
        role="toolbar"
        aria-label="Page actions"
      >
        {signInLabel && signInHref && (
          <a
            href={signInHref}
            onClick={onSignInClick}
            className={cn(
              buttonVariants({ variant: 'solid', tone: 'primary', size: 'sm' }),
              'flex-1',
            )}
          >
            {signInLabel}
          </a>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss"
            className="text-ink-muted hover:bg-surface-sunken flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(shell, 'justify-center', className)}
      role="toolbar"
      aria-label="Page actions"
    >
      {children}
    </div>
  );
}
