'use client';

export default function LocalCircleDetailError({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <p className="text-[rgb(var(--muted-foreground))]">
        Could not load this circle.{' '}
        <button
          type="button"
          onClick={reset}
          className="text-[rgb(var(--brand-600))] underline hover:no-underline"
        >
          Try again
        </button>
      </p>
    </div>
  );
}
