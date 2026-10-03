'use client';

export default function AdminMarketplaceError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[40vh] max-w-5xl flex-col items-center justify-center gap-4 px-4 text-center sm:px-6">
      <p className="text-sm text-[rgb(var(--muted-foreground))]">
        Could not load the marketplace dashboard.
      </p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex min-h-[44px] items-center rounded-md bg-[rgb(var(--brand-600))] px-4 py-2 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))]"
      >
        Try again
      </button>
    </main>
  );
}
