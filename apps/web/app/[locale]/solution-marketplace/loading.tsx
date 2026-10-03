export default function SolutionMarketplaceLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-3 h-4 w-40 animate-pulse rounded bg-gray-100" />
      <div className="mb-3 h-10 w-3/4 max-w-xl animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-6 h-4 w-96 max-w-full animate-pulse rounded bg-gray-100" />
      <div className="mb-10 flex gap-3">
        <div className="h-11 w-44 animate-pulse rounded-md bg-gray-200" />
        <div className="h-11 w-40 animate-pulse rounded-md bg-gray-100" />
      </div>
      <div className="mb-4 h-6 w-44 animate-pulse rounded bg-gray-200" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="overflow-hidden rounded-2xl ring-1 ring-black/5">
            <div className="aspect-[16/10] animate-pulse bg-gray-200" />
            <div className="p-4">
              <div className="mb-2 h-4 w-full animate-pulse rounded bg-gray-200" />
              <div className="mb-3 h-3 w-4/5 animate-pulse rounded bg-gray-100" />
              <div className="h-3 w-24 animate-pulse rounded bg-gray-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
