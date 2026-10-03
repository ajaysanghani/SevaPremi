'use client';

export default function MetricsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col items-center px-4 py-16 text-center sm:px-6">
      <p className="font-semibold text-gray-800">Could not load inbox metrics.</p>
      <p className="mt-1 text-sm text-gray-500">{error.message}</p>
      <button
        onClick={reset}
        className="mt-4 rounded-md bg-indigo-900 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800"
      >
        Try again
      </button>
    </div>
  );
}
