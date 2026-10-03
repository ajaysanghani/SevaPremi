'use client';

import { useEffect } from 'react';
import { AlertCircle, RefreshCcw } from 'lucide-react';
import { Link } from '@/i18n/routing';

export default function ContributionsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[dashboard/contributions] render error', error);
  }, [error]);

  return (
    <main className="mx-auto flex max-w-xl flex-col items-center justify-center px-6 py-20 text-center">
      <span
        className="grid h-12 w-12 place-items-center rounded-full bg-amber-100 text-amber-700"
        aria-hidden="true"
      >
        <AlertCircle className="h-6 w-6" />
      </span>
      <h1 className="text-ink mt-5 text-2xl font-semibold tracking-tight">
        We couldn&rsquo;t load your contributions
      </h1>
      <p className="text-ink-muted mt-3 text-sm leading-relaxed">
        Something went wrong rendering this page. Try again, or head back home.
      </p>
      {error.digest ? (
        <p className="text-ink-muted mt-2 font-mono text-xs">{error.digest}</p>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="bg-brand-700 hover:bg-brand-800 focus-visible:outline-ring inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-2 text-sm font-semibold text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <RefreshCcw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
        <Link
          href="/dashboard"
          className="border-border hover:bg-surface-sunken inline-flex min-h-[44px] items-center justify-center rounded-full border px-6 py-2 text-sm font-semibold"
        >
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
