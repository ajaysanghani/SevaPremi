export default function CrisisLoading() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="mb-4 h-5 w-24 animate-pulse rounded-full bg-red-100" />
      <div className="mb-2 h-8 w-3/4 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-6 h-4 w-40 animate-pulse rounded bg-gray-100" />
      <div className="mb-8 divide-y divide-gray-100 rounded-lg border border-gray-100">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center justify-between px-5 py-4">
            <div className="space-y-1.5">
              <div className="h-4 w-32 animate-pulse rounded bg-gray-200" />
              <div className="h-3 w-24 animate-pulse rounded bg-gray-100" />
            </div>
            <div className="h-10 w-28 animate-pulse rounded-md bg-red-100" />
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-gray-100" />
      </div>
    </div>
  );
}
