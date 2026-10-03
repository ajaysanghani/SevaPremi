'use client';

import { Link } from '@/i18n/routing';

export default function BeASevaMentorError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="bg-sevapremi-khadi text-sevapremi-indigoDeep flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-sevapremi-indigoDeep/70">This page could not be loaded.</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="bg-terracotta-700 hover:bg-terracotta-800 focus-visible:outline-ring inline-flex min-h-[44px] items-center rounded-full px-6 py-3 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Try again
        </button>
        <Link
          href="/"
          className="border-sevapremi-indigoDeep/25 text-sevapremi-indigoDeep hover:bg-sevapremi-indigoDeep/5 inline-flex min-h-[44px] items-center rounded-full border bg-white/60 px-6 py-3 text-sm font-semibold"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
