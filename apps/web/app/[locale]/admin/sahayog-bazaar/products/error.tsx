'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[admin/sahayog-bazaar/products] render error', error);
  }, [error]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-16 text-center sm:px-6">
      <h1 className="text-xl font-semibold text-[rgb(var(--foreground))]">
        Couldn’t load the products console
      </h1>
      <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
        Something went wrong. Please try again.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-emerald-700 px-6 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
      >
        Try again
      </button>
    </main>
  );
}
