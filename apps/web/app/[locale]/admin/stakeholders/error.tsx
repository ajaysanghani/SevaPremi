'use client';

export default function AdminStakeholdersError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[40vh] max-w-4xl flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm text-[rgb(var(--muted-foreground))]">
        Could not load the stakeholder verification queue.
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
