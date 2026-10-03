'use client';

import { useEffect } from 'react';
import { AlertCircle, RefreshCcw } from 'lucide-react';
import { Button } from '@sevapremi/ui';

// Shared skeleton + error body for the P3.9.5 order/cart segments.
// (English literals — i18n is postponed per CLAUDE.md.)

export function ListSkeleton() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6" aria-hidden="true">
      <div className="bg-surface-sunken h-8 w-40 animate-pulse rounded-md" />
      <div className="mt-6 space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="bg-surface-sunken h-24 animate-pulse rounded-2xl" />
        ))}
      </div>
    </main>
  );
}

export function SegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[sevashop] segment error', error);
  }, [error]);

  return (
    <main className="mx-auto max-w-xl px-6 py-20 text-center">
      <span
        className="bg-surface-sunken text-ink-muted mx-auto grid h-12 w-12 place-items-center rounded-full"
        aria-hidden="true"
      >
        <AlertCircle className="h-6 w-6" />
      </span>
      <h1 className="text-ink mt-5 text-xl font-semibold">Something went wrong</h1>
      <p className="text-ink-muted mt-2 text-sm">We couldn’t load this page. Please try again.</p>
      <div className="mt-6 flex justify-center">
        <Button onClick={() => reset()}>
          <RefreshCcw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
      </div>
    </main>
  );
}
