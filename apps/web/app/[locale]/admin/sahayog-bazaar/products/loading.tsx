// Skeleton placeholder for /admin/sahayog-bazaar/products — pure CSS, no hooks.
export default function Loading() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="h-4 w-40 animate-pulse rounded bg-gray-100" />
      <div className="mt-3 h-7 w-56 animate-pulse rounded-md bg-gray-100" />
      <div className="mt-6 flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-6 w-20 animate-pulse rounded-full bg-gray-100" />
        ))}
      </div>
      <div className="mt-6 space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-14 animate-pulse rounded-md bg-gray-100" />
        ))}
      </div>
    </main>
  );
}
