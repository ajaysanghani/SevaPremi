'use client';

import { useEffect } from 'react';

export default function MissionReplicateError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[missions/[slug]/replicate] route error', error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold text-gray-900">Could not load the replicate form.</h1>
      <p className="mx-auto mt-3 max-w-prose text-sm text-gray-600">
        Something went wrong. Please try again.
      </p>
      <div className="mt-6">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[rgb(var(--brand-600))] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
