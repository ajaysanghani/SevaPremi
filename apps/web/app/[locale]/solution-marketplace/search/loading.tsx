export default function MarketplaceSearchLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-2 h-8 w-64 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-4 h-4 w-80 max-w-full animate-pulse rounded bg-gray-100" />
      <div className="h-11 w-full max-w-xl animate-pulse rounded-full bg-gray-100" />
      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-2xl bg-gray-100" />
        ))}
      </div>
    </div>
  );
}
