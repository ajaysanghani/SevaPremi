export default function InspirationsLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-2 h-8 w-40 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-8 h-4 w-72 animate-pulse rounded bg-gray-100" />
      <div className="mb-6 flex gap-3">
        <div className="h-9 w-36 animate-pulse rounded-full bg-gray-100" />
        <div className="h-9 w-28 animate-pulse rounded-full bg-gray-100" />
        <div className="h-9 w-48 animate-pulse rounded-md bg-gray-100" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="overflow-hidden rounded-lg border border-gray-100">
            <div className="h-36 animate-pulse bg-gray-100" />
            <div className="space-y-2 p-4">
              <div className="h-3 w-16 animate-pulse rounded-full bg-gray-100" />
              <div className="h-5 w-full animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-gray-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
