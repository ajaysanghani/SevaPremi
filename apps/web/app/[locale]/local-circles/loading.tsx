export default function LocalCirclesLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-2">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-[rgb(var(--muted))]" />
        <div className="h-5 w-96 animate-pulse rounded-lg bg-[rgb(var(--muted))]" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-44 animate-pulse rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))]"
          />
        ))}
      </div>
    </div>
  );
}
