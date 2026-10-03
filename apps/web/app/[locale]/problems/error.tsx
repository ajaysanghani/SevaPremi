'use client';

import { useEffect } from 'react';
import { Link } from '@/i18n/routing';

export default function ProblemsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[problems] route error', error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl px-6 py-20 text-center">
      <h1 className="text-2xl font-semibold text-gray-900">
        We couldn&apos;t load the problems directory.
      </h1>
      <p className="mx-auto mt-3 max-w-prose text-sm text-gray-600">
        The directory had a hiccup. Try again, or report a new problem in the meantime.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          Try again
        </button>
        <Link
          href={'/problems/new' as never}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-900 hover:bg-gray-50"
        >
          Report a problem
        </Link>
      </div>
    </div>
  );
}
