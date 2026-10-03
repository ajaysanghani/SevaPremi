export default function GlossaryLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 h-4 w-24 animate-pulse rounded bg-gray-200" />
      <div className="mb-8">
        <div className="h-9 w-32 animate-pulse rounded-lg bg-gray-200" />
        <div className="mt-2 h-5 w-56 animate-pulse rounded bg-gray-100" />
      </div>
      <div className="mb-8 flex flex-wrap gap-1.5">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="h-7 w-7 animate-pulse rounded-md bg-gray-100" />
        ))}
      </div>
      <div className="space-y-10">
        {[1, 2, 3].map((i) => (
          <div key={i}>
            <div className="mb-3 h-7 w-8 animate-pulse rounded bg-gray-200" />
            <div className="space-y-4">
              {[1, 2, 3].map((j) => (
                <div key={j}>
                  <div className="h-4 w-32 animate-pulse rounded bg-blue-100" />
                  <div className="mt-1 h-4 w-full animate-pulse rounded bg-gray-100" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
