// Skeleton placeholder for /sahayog-bazaar/kendra — pure CSS, no hooks.
export default function Loading() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="h-7 w-48 animate-pulse rounded-md bg-gray-100" />
      <div className="mt-2 h-4 w-72 animate-pulse rounded bg-gray-100" />
      <div className="mt-8 h-5 w-40 animate-pulse rounded bg-gray-100" />
      <div className="mt-4 space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-gray-100" />
        ))}
      </div>
    </main>
  );
}
