'use client';

export default function SocialDraftError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10 text-center">
      <p className="font-semibold text-gray-800">Could not load the social draft tool.</p>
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
