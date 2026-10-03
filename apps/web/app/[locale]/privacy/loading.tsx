export default function PrivacyLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-2 h-3 w-24 animate-pulse rounded bg-gray-100" />
      <div className="mb-4 h-9 w-3/4 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-8 h-4 w-40 animate-pulse rounded bg-gray-100" />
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
