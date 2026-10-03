// Skeleton placeholder for /sahayog-bazaar/merchant — pure CSS, no hooks.
export default function Loading() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="h-7 w-56 animate-pulse rounded-md bg-gray-100" />
      <div className="mt-2 h-4 w-80 animate-pulse rounded-md bg-gray-100" />
      <div className="mt-8 h-5 w-32 animate-pulse rounded bg-gray-100" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-12 animate-pulse rounded-md bg-gray-100" />
        ))}
      </div>
    </main>
  );
}
