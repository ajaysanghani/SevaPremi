'use client';

export default function SolutionMarketplaceError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-gray-600">We couldn&apos;t load the Solution Marketplace just now.</p>
      <button
        type="button"
        onClick={reset}
        className="rounded-md bg-[rgb(var(--brand-600))] px-4 py-2 text-sm font-medium text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
      >
        Try again
      </button>
    </div>
  );
}
