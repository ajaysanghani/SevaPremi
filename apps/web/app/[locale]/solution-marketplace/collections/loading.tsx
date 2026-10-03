export default function SolutionCollectionsLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-2 h-4 w-28 animate-pulse rounded bg-gray-100" />
      <div className="mb-3 h-9 w-96 max-w-full animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-8 h-4 w-80 max-w-full animate-pulse rounded bg-gray-100" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="rounded-2xl border border-gray-200 p-5">
            <div className="size-6 animate-pulse rounded bg-gray-200" />
            <div className="mt-3 h-5 w-40 animate-pulse rounded bg-gray-200" />
            <div className="mt-2 h-3 w-full animate-pulse rounded bg-gray-100" />
            <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-gray-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
