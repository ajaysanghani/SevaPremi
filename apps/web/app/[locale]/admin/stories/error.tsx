'use client';

export default function AdminStoriesError({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <p className="text-sm text-red-600">Failed to load stories. Please try again.</p>
      <button
        onClick={reset}
        className="mt-3 rounded-lg border border-[rgb(var(--border))] px-4 py-2 text-sm hover:bg-[rgb(var(--muted))]"
      >
        Retry
      </button>
    </div>
  );
}
