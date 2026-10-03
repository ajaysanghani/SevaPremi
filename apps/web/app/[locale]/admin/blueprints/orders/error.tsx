'use client';

export default function AdminBlueprintOrdersError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 text-center">
      <p className="text-sm text-rose-700">{error.message}</p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 text-sm text-[rgb(var(--muted-foreground))] underline hover:text-[rgb(var(--foreground))]"
      >
        Retry
      </button>
    </div>
  );
}
