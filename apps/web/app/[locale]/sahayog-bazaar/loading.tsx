// Skeleton placeholder for /sahayog-bazaar. Pure CSS — no text, no hooks. Mirrors the
// real catalogue shape: header block, filter chip row, then a product-card grid
// (16:10 media + title/price bars). Token-built; no emerald, no gray.

export default function Loading() {
  return (
    <main className="bg-surface pb-20" aria-hidden="true">
      <header className="border-border bg-surface border-b">
        <div className="mx-auto max-w-7xl px-4 pb-6 pt-10 sm:px-6 sm:pt-12 lg:px-8">
          <div className="bg-surface-sunken h-8 w-40 animate-pulse rounded-md" />
          <div className="bg-surface-sunken mt-3 h-4 w-3/4 max-w-xl animate-pulse rounded-md" />
          <div className="bg-surface-sunken mt-5 h-11 w-48 animate-pulse rounded-full" />
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-surface-sunken h-7 w-20 animate-pulse rounded-full" />
          ))}
        </div>

        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <li
              key={i}
              className="border-border bg-surface-raised overflow-hidden rounded-2xl border shadow-sm ring-1 ring-black/5"
            >
              <div className="bg-surface-sunken aspect-[16/10] animate-pulse" />
              <div className="p-4">
                <div className="bg-surface-sunken h-5 w-16 animate-pulse rounded-full" />
                <div className="bg-surface-sunken mt-2 h-4 w-3/4 animate-pulse rounded-md" />
                <div className="bg-surface-sunken mt-3 h-4 w-20 animate-pulse rounded-md" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
