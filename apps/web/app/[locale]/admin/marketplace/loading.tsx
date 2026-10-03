export default function AdminMarketplaceLoading() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="h-8 w-56 animate-pulse rounded bg-[rgb(var(--muted))]" />
      <div className="mt-2 h-4 w-80 animate-pulse rounded bg-[rgb(var(--muted))]" />
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-[rgb(var(--muted))]" />
        ))}
      </div>
    </main>
  );
}
