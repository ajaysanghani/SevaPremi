export default function MembersLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Hero skeleton */}
      <div className="mb-6 space-y-3">
        <div className="h-8 w-64 animate-pulse rounded bg-[rgb(var(--muted))]" />
        <div className="h-4 w-96 animate-pulse rounded bg-[rgb(var(--muted))]" />
        <div className="h-10 w-72 animate-pulse rounded-2xl bg-[rgb(var(--muted))]" />
      </div>

      <div className="lg:flex lg:gap-8">
        {/* Filter rail skeleton */}
        <aside className="mb-4 hidden w-60 shrink-0 space-y-3 lg:block">
          <div className="h-4 w-16 animate-pulse rounded bg-[rgb(var(--muted))]" />
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-9 animate-pulse rounded-lg bg-[rgb(var(--muted))]" />
          ))}
        </aside>

        {/* Card grid skeleton */}
        <div className="min-w-0 flex-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex flex-col gap-3 rounded-2xl border border-[rgb(var(--border))] p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-[rgb(var(--muted))]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-32 animate-pulse rounded bg-[rgb(var(--muted))]" />
                    <div className="h-3 w-24 animate-pulse rounded bg-[rgb(var(--muted))]" />
                  </div>
                </div>
                <div className="h-4 w-full animate-pulse rounded bg-[rgb(var(--muted))]" />
                <div className="flex gap-1.5">
                  <div className="h-5 w-16 animate-pulse rounded-full bg-[rgb(var(--muted))]" />
                  <div className="h-5 w-14 animate-pulse rounded-full bg-[rgb(var(--muted))]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
