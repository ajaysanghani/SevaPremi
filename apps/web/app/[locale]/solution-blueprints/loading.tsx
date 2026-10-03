export default function SolutionBlueprintsLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-2 h-8 w-56 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-8 h-4 w-80 max-w-full animate-pulse rounded bg-gray-100" />
      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        <div className="hidden lg:block lg:w-60 lg:shrink-0">
          <div className="mb-3 h-4 w-24 animate-pulse rounded bg-gray-100" />
          <div className="space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-8 w-full animate-pulse rounded-lg bg-gray-100" />
            ))}
          </div>
        </div>
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
    </div>
  );
}
