// Skeleton placeholder for /sahayog-bazaar/sell — pure CSS, no hooks.
export default function Loading() {
  return (
    <main className="bg-[rgb(var(--background))] pb-20">
      <header className="border-b border-[rgb(var(--border))] bg-emerald-50 dark:bg-emerald-950/20">
        <div className="mx-auto max-w-2xl px-6 pb-10 pt-16 sm:pt-20">
          <div className="mx-auto h-4 w-24 animate-pulse rounded-full bg-emerald-100" />
          <div className="mx-auto mt-4 h-9 w-2/3 animate-pulse rounded-md bg-emerald-100/80" />
          <div className="mx-auto mt-4 h-4 w-full animate-pulse rounded-md bg-gray-100" />
        </div>
      </header>
      <div className="mx-auto max-w-2xl space-y-4 px-6 py-10">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-12 animate-pulse rounded-md bg-gray-100" />
        ))}
      </div>
    </main>
  );
}
