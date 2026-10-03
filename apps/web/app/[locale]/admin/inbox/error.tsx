'use client';

export default function InboxError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex h-[calc(100vh-4rem)] items-center justify-center px-6">
      <div className="text-center">
        <p className="font-semibold text-gray-800">Could not load the editorial inbox.</p>
        <p className="mt-1 text-sm text-gray-500">{error.message}</p>
        <button
          onClick={reset}
          className="mt-4 rounded-md bg-indigo-900 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
