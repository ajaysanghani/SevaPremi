'use client';

export default function LocalCirclesError({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <p className="text-[rgb(var(--muted-foreground))]">
        Could not load circles. Please{' '}
        <button
          type="button"
          onClick={reset}
          className="text-[rgb(var(--brand-600))] underline hover:no-underline"
        >
          try again
        </button>
        .
      </p>
    </div>
  );
}
