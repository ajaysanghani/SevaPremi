// Skeleton placeholder for /samaj-vikas.
// Pure CSS — no text content, no hooks, no client boundary. Matches the
// real page's shape: emerald gradient backdrop, a centred header block,
// then ~7 category card skeletons stacked in a single-column grid.

export default function Loading() {
  return (
    <main className="bg-gradient-to-b from-emerald-50/60 via-white to-white pb-20">
      {/* ── Header skeleton ──────────────────────────────────────── */}
      <header className="mx-auto max-w-3xl px-6 pb-10 pt-16 sm:pt-20">
        <div className="mx-auto h-6 w-32 animate-pulse rounded-full bg-emerald-100" />
        <div className="mx-auto mt-6 h-10 w-3/4 animate-pulse rounded-md bg-emerald-100/80" />
        <div className="mx-auto mt-4 h-4 w-full animate-pulse rounded-md bg-gray-100" />
        <div className="mx-auto mt-2 h-4 w-5/6 animate-pulse rounded-md bg-gray-100" />
      </header>

      {/* ── Category-card skeletons ──────────────────────────────── */}
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 sm:px-6 lg:px-8">
        {Array.from({ length: 7 }).map((_, i) => (
          <section
            key={i}
            aria-hidden="true"
            className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-emerald-100" />
              <div className="min-w-0 flex-1">
                <div className="h-6 w-2/3 animate-pulse rounded-md bg-gray-100" />
                <div className="mt-3 h-3 w-full animate-pulse rounded-md bg-gray-100" />
                <div className="mt-2 h-3 w-4/5 animate-pulse rounded-md bg-gray-100" />
              </div>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {Array.from({ length: 3 }).map((__, j) => (
                <div key={j} className="h-32 animate-pulse rounded-xl bg-gray-100" />
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
