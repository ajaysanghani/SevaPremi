// Skeleton for /sahayog-bazaar/me — header + three section blocks. Token-built.
export default function Loading() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6" aria-hidden="true">
      <div className="bg-surface-sunken h-8 w-40 animate-pulse rounded-md" />
      <div className="mt-8 space-y-8">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i}>
            <div className="bg-surface-sunken h-6 w-32 animate-pulse rounded-md" />
            <div className="bg-surface-sunken mt-3 h-24 animate-pulse rounded-2xl" />
          </div>
        ))}
      </div>
    </main>
  );
}
