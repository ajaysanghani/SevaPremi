// Skeleton placeholder for /sahayog-bazaar/merchant/consignments — pure CSS, no hooks.
export default function Loading() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="h-4 w-36 animate-pulse rounded bg-gray-100" />
      <div className="mt-3 h-7 w-64 animate-pulse rounded-md bg-gray-100" />
      <div className="mt-8 space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-11 animate-pulse rounded-md bg-gray-100" />
        ))}
      </div>
    </main>
  );
}
