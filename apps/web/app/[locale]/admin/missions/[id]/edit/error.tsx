'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h2 className="text-base font-semibold text-red-600">Something went wrong</h2>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        {error.message ?? 'Could not load the template editor.'}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 inline-flex min-h-[44px] items-center rounded-md border border-[rgb(var(--border))] px-4 py-2 text-sm font-medium hover:bg-[rgb(var(--muted))]"
      >
        Try again
      </button>
    </div>
  );
}
