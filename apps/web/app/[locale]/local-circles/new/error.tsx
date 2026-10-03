'use client';

import { useEffect } from 'react';

export default function StartCircleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[start-circle] route error', error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl px-6 py-20 text-center">
      <h1 className="text-ink text-2xl font-semibold">Something went wrong</h1>
      <p className="text-ink-muted mx-auto mt-3 max-w-prose text-sm">
        We couldn’t open the start-a-circle form. Please try again.
      </p>
      <div className="mt-6">
        <button
          type="button"
          onClick={reset}
          className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold text-white"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
