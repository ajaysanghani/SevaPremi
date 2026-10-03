/** Loading skeleton for the deck + pledge pages — hero-shaped boxes so the swap does not shift. */
export function DeckPageSkeleton() {
  return (
    <div className="bg-surface-sunken" role="status">
      <span className="sr-only">Loading…</span>
      <div aria-hidden="true">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
          <div className="bg-sevapremi-indigoDeep/10 mb-4 h-6 w-36 animate-pulse rounded-full" />
          <div className="bg-sevapremi-indigoDeep/10 mb-4 h-10 w-2/3 animate-pulse rounded-lg sm:h-12" />
          <div className="bg-sevapremi-indigoDeep/5 mb-2 h-5 w-full max-w-2xl animate-pulse rounded" />
          <div className="bg-sevapremi-indigoDeep/5 mb-8 h-5 w-4/5 max-w-xl animate-pulse rounded" />
          <div className="mb-10 flex flex-col gap-3 sm:flex-row">
            <div className="bg-sevapremi-indigoDeep/10 h-12 w-full animate-pulse rounded-full sm:w-32" />
            <div className="bg-sevapremi-indigoDeep/5 h-12 w-full animate-pulse rounded-full sm:w-44" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="bg-sevapremi-indigoDeep/5 h-40 animate-pulse rounded-2xl" />
            <div className="bg-sevapremi-indigoDeep/5 h-40 animate-pulse rounded-2xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
