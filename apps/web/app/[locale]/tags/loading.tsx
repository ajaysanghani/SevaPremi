export default function TagsLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-3 h-3 w-24 animate-pulse rounded bg-gray-100" />
      <div className="mb-4 h-9 w-2/3 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-12 h-5 w-1/2 animate-pulse rounded bg-gray-100" />
      <div className="space-y-8">
        {[1, 2, 3].map((i) => (
          <div key={i}>
            <div className="mb-3 h-3 w-16 animate-pulse rounded bg-gray-100" />
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 8 }).map((_, j) => (
                <div key={j} className="h-7 w-20 animate-pulse rounded-full bg-gray-100" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
