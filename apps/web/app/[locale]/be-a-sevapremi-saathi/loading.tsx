export default function SaathiFellowshipLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-6 h-4 w-32 animate-pulse rounded bg-gray-200" />
      <div className="mb-4 h-12 w-3/4 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-2 h-5 w-full animate-pulse rounded bg-gray-100" />
      <div className="mb-12 h-5 w-2/3 animate-pulse rounded bg-gray-100" />
      <div className="mb-12 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-lg bg-gray-100" />
        ))}
      </div>
      <div className="space-y-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className={`h-4 animate-pulse rounded bg-gray-100 ${i % 3 === 0 ? 'w-2/3' : 'w-full'}`}
          />
        ))}
      </div>
    </div>
  );
}
