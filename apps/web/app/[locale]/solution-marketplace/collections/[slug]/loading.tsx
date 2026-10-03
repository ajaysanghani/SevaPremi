export default function SolutionCollectionDetailLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-5 h-4 w-28 animate-pulse rounded bg-gray-100" />
      <div className="mb-3 h-9 w-72 max-w-full animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-8 h-4 w-96 max-w-full animate-pulse rounded bg-gray-100" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="overflow-hidden rounded-2xl ring-1 ring-black/5">
            <div className="aspect-[16/10] animate-pulse bg-gray-200" />
            <div className="p-4">
              <div className="mb-2 h-4 w-full animate-pulse rounded bg-gray-200" />
              <div className="h-3 w-4/5 animate-pulse rounded bg-gray-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
