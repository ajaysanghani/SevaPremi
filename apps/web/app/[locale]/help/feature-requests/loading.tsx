export default function FeatureRequestsLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 h-4 w-24 animate-pulse rounded bg-gray-200" />
      <div className="mb-8 flex items-start justify-between">
        <div>
          <div className="h-7 w-48 animate-pulse rounded-lg bg-gray-200" />
          <div className="mt-2 h-4 w-64 animate-pulse rounded bg-gray-100" />
        </div>
        <div className="h-9 w-36 animate-pulse rounded-md bg-gray-200" />
      </div>
      <div className="mb-6 flex gap-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-6 w-16 animate-pulse rounded-full bg-gray-100" />
        ))}
      </div>
      <div className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-start gap-4 px-5 py-4">
            <div className="flex flex-col items-center gap-1">
              <div className="h-4 w-4 animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-8 animate-pulse rounded bg-gray-200" />
            </div>
            <div className="flex-1">
              <div className="mb-2 h-3 w-16 animate-pulse rounded-full bg-gray-100" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-gray-200" />
              <div className="mt-1.5 h-3 w-full animate-pulse rounded bg-gray-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
