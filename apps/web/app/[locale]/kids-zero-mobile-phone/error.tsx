'use client';

import { buttonVariants, cn } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';

export default function KidsZeroMobilePhoneError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="bg-surface text-ink flex min-h-[60vh] flex-col items-center justify-center gap-5 px-4 text-center">
      <p className="text-ink-muted text-lg">This page could not be loaded.</p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={reset}
          className={cn(buttonVariants({ variant: 'solid', tone: 'terracotta', size: 'lg' }))}
        >
          Try again
        </button>
        <Link
          href="/"
          className={cn(buttonVariants({ variant: 'outline', tone: 'indigo', size: 'lg' }))}
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
