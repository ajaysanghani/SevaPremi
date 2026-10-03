'use client';

import { Link } from '@/i18n/routing';

export default function StakeholderDetailError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 px-4 py-12 text-center">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Could not load this stakeholder</h1>
        <p className="max-w-md text-sm text-[rgb(var(--muted-foreground))]">
          Something went wrong while loading the stakeholder profile. Try again, or browse the full
          directory.
        </p>
      </div>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="border-brand-300 hover:bg-brand-50 dark:hover:bg-brand-950/30 inline-flex min-h-[44px] items-center rounded-full border px-5 py-2 text-sm"
        >
          Try again
        </button>
        <Link
          href="/solvers"
          className="bg-brand-600 hover:bg-brand-700 inline-flex min-h-[44px] items-center rounded-full px-5 py-2 text-sm font-semibold text-white"
        >
          All Solvers
        </Link>
      </div>
    </div>
  );
}
