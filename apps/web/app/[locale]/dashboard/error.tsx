'use client';

import { useEffect } from 'react';
import { AlertCircle, RefreshCcw } from 'lucide-react';
import { Link } from '@/i18n/routing';

// Route-level error boundary for /dashboard. The dashboard surface is a
// ComingSoon stub today, so the most likely failure mode is i18n /
// translator setup rather than data fetching — but the boundary still
// gives users a recover path instead of the framework default page.
export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[dashboard] render error', error);
  }, [error]);

  return (
    <main className="mx-auto flex max-w-xl flex-col items-center justify-center px-6 py-20 text-center">
      <span
        className="grid h-12 w-12 place-items-center rounded-full bg-amber-100 text-amber-700"
        aria-hidden="true"
      >
        <AlertCircle className="h-6 w-6" />
      </span>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        We couldn&rsquo;t load your dashboard
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[rgb(var(--muted-foreground))]">
        Something went wrong rendering this page. Try again, or head back home.
      </p>
      {error.digest ? (
        <p className="mt-2 font-mono text-xs text-[rgb(var(--muted-foreground))]">{error.digest}</p>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
        >
          <RefreshCcw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[rgb(var(--border))] px-6 py-2 text-sm font-semibold hover:bg-[rgb(var(--muted))]"
        >
          Go home
        </Link>
      </div>
    </main>
  );
}
