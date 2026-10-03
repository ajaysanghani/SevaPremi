'use client';

export default function StakeholderIndexError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="bg-surface flex min-h-screen flex-col items-center justify-center gap-4 px-4">
      <p className="text-ink-muted">Something went wrong loading this page.</p>
      <button
        type="button"
        onClick={reset}
        className="border-border text-ink-muted hover:bg-surface-sunken rounded-lg border bg-white px-4 py-2 text-sm"
      >
        Try again
      </button>
      {error.digest ? <p className="text-xs text-neutral-400">ref: {error.digest}</p> : null}
    </div>
  );
}
