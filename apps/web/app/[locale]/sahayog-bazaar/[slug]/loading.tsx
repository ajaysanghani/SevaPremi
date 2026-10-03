// Skeleton placeholder for /sahayog-bazaar/[slug] — pure CSS, no hooks.
export default function Loading() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="h-3 w-40 animate-pulse rounded bg-gray-100" />
      <div className="mt-5 h-4 w-32 animate-pulse rounded bg-gray-100" />
      <div className="mt-3 h-9 w-3/4 animate-pulse rounded-md bg-gray-100" />
      <div className="mt-2 h-4 w-40 animate-pulse rounded bg-gray-100" />
      <div className="mt-5 h-8 w-32 animate-pulse rounded-md bg-gray-100" />
      <div className="mt-6 space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-4 w-full animate-pulse rounded bg-gray-100" />
        ))}
      </div>
    </main>
  );
}
