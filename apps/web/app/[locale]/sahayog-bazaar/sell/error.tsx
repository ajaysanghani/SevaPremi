'use client';

import { useEffect } from 'react';
import { AlertCircle, RefreshCcw } from 'lucide-react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[sevashop/sell] render error', error);
  }, [error]);

  return (
    <main className="bg-[rgb(var(--background))] pb-20">
      <section
        role="alert"
        aria-labelledby="sevashop-sell-error-heading"
        className="mx-auto mt-20 max-w-xl rounded-2xl border border-amber-100 bg-[rgb(var(--background))] px-6 py-10 text-center shadow-sm sm:px-10"
      >
        <span
          className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-amber-100 text-amber-700"
          aria-hidden="true"
        >
          <AlertCircle className="h-6 w-6" />
        </span>
        <h1
          id="sevashop-sell-error-heading"
          className="mt-5 text-2xl font-semibold tracking-tight text-[rgb(var(--foreground))]"
        >
          We couldn’t load the application form
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[rgb(var(--muted-foreground))]">
          Something went wrong. Try again, and if it keeps failing, drop us a line.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          <RefreshCcw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
      </section>
    </main>
  );
}
