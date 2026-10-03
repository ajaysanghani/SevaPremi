'use client';

export default function AdminMembersError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-lg font-semibold">Could not load members</h1>
      <p className="text-sm text-[rgb(var(--muted-foreground))]">Something went wrong.</p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex min-h-[44px] items-center rounded-full border border-[rgb(var(--border))] px-5 py-2 text-sm hover:bg-[rgb(var(--muted))]"
      >
        Try again
      </button>
    </div>
  );
}
