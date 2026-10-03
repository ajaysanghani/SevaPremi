'use client';

import { Link } from '@/i18n/routing';

export default function CategoryHubError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-24 text-center sm:px-6 lg:px-8">
      <h2 className="mb-3 text-xl font-bold text-[rgb(var(--foreground))]">
        Something went wrong loading this category.
      </h2>
      <p className="mb-6 text-sm text-[rgb(var(--muted-foreground))]">
        This is likely a temporary issue. Try again or browse all categories.
      </p>
      <div className="flex justify-center gap-3">
        <button
          onClick={reset}
          className="inline-flex min-h-[44px] items-center rounded-full border border-[rgb(var(--border))] px-5 py-2.5 text-sm font-medium hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          Try again
        </button>
        <Link
          href="/problem-categories"
          className="inline-flex min-h-[44px] items-center rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          Browse categories
        </Link>
      </div>
    </div>
  );
}
