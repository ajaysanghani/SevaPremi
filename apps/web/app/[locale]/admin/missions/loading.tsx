export default function AdminMissionsLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-6 space-y-2">
        <div className="h-3 w-16 animate-pulse rounded bg-gray-100" />
        <div className="h-7 w-32 animate-pulse rounded bg-gray-100" />
      </div>
      <div className="flex gap-1 rounded-xl border border-gray-100 bg-gray-50 p-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-9 flex-1 animate-pulse rounded-lg bg-gray-100" />
        ))}
      </div>
      <div className="mt-6 space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-gray-100 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-2">
                <div className="h-4 w-20 animate-pulse rounded-full bg-gray-100" />
                <div className="h-5 w-64 animate-pulse rounded bg-gray-100" />
              </div>
              <div className="flex gap-2">
                <div className="h-9 w-20 animate-pulse rounded-md bg-gray-100" />
                <div className="h-9 w-20 animate-pulse rounded-md bg-gray-100" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
