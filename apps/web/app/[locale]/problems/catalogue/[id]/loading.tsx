export default function CatalogueDetailLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6 h-4 w-28 animate-pulse rounded bg-gray-200" />
      <div className="mb-3 flex gap-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-6 w-20 animate-pulse rounded-full bg-gray-100" />
        ))}
      </div>
      <div className="h-9 w-3/4 animate-pulse rounded-lg bg-gray-200" />
      <div className="mt-3 h-5 w-full animate-pulse rounded bg-gray-100" />
      <div className="mt-1 h-5 w-2/3 animate-pulse rounded bg-gray-100" />
    </div>
  );
}
