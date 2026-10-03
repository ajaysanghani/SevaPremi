export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="h-4 w-32 animate-pulse rounded bg-[rgb(var(--muted))]" />
      <div className="mt-6 h-6 w-64 animate-pulse rounded bg-[rgb(var(--muted))]" />
      <div className="mt-2 h-4 w-80 animate-pulse rounded bg-[rgb(var(--muted))]" />
      <div className="mt-8 space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-14 animate-pulse rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--muted))]"
          />
        ))}
      </div>
    </div>
  );
}
