'use client';

export default function WelcomeError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-neutral-50 px-4">
      <p className="text-neutral-700">Something went wrong loading the welcome page.</p>
      <button
        type="button"
        onClick={reset}
        className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm text-neutral-600 hover:bg-neutral-50"
      >
        Try again
      </button>
    </div>
  );
}
