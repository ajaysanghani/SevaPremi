// Skeleton for the merchant orders console.
export default function Loading() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6" aria-hidden="true">
      <div className="bg-surface-sunken h-8 w-48 animate-pulse rounded-md" />
      <ul className="mt-6 space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <li
            key={i}
            className="border-border bg-surface-raised rounded-2xl border p-4 shadow-sm ring-1 ring-black/5"
          >
            <div className="bg-surface-sunken h-5 w-24 animate-pulse rounded-md" />
            <div className="bg-surface-sunken mt-3 h-4 w-2/3 animate-pulse rounded-md" />
            <div className="bg-surface-sunken mt-3 h-11 w-40 animate-pulse rounded-lg" />
          </li>
        ))}
      </ul>
    </main>
  );
}
