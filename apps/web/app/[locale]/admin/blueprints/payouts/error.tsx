'use client';

export default function AdminBlueprintPayoutsError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-[rgb(var(--muted-foreground))]">
        Could not load payout KYC submissions. Please try again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-md bg-indigo-900 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
      >
        Retry
      </button>
    </div>
  );
}
