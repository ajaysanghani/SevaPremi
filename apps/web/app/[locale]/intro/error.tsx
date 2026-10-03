'use client';

export default function IntroError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="bg-sevapremi-khadi flex min-h-screen flex-col items-center justify-center gap-4 px-4">
      <p className="text-neutral-700">Something went wrong loading the intro deck.</p>
      <button
        type="button"
        onClick={reset}
        className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm text-neutral-600 hover:bg-neutral-50"
      >
        Try again
      </button>
      {error.digest ? <p className="text-xs text-neutral-400">ref: {error.digest}</p> : null}
    </div>
  );
}
