export default function ProfileViewLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Back link skeleton */}
      <div className="bg-surface-sunken mb-4 h-5 w-28 animate-pulse rounded" />

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="bg-surface-sunken h-16 w-16 shrink-0 animate-pulse rounded-full" />
          <div className="space-y-2">
            <div className="bg-surface-sunken h-7 w-40 animate-pulse rounded" />
            <div className="bg-surface-sunken h-4 w-28 animate-pulse rounded" />
            <div className="bg-surface-sunken h-4 w-56 animate-pulse rounded" />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="bg-surface-sunken h-11 w-28 animate-pulse rounded-full" />
          <div className="bg-surface-sunken h-11 w-24 animate-pulse rounded-full" />
        </div>
      </div>

      {/* Body */}
      <div className="mt-6 lg:flex lg:gap-8">
        <div className="min-w-0 flex-1 space-y-6">
          <div className="bg-surface-sunken h-4 w-full animate-pulse rounded" />
          <div className="bg-surface-sunken h-4 w-5/6 animate-pulse rounded" />
          <div className="bg-surface-sunken h-4 w-3/4 animate-pulse rounded" />
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bg-surface-sunken h-14 w-full animate-pulse rounded-xl" />
            ))}
          </div>
        </div>
        <div className="mt-8 space-y-4 lg:mt-0 lg:w-72 lg:shrink-0">
          <div className="bg-surface-sunken h-24 w-full animate-pulse rounded-xl" />
          <div className="bg-surface-sunken h-20 w-full animate-pulse rounded-xl" />
        </div>
      </div>
    </div>
  );
}
