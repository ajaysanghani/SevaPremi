export default function SolversLoading() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-3 h-8 w-40 animate-pulse rounded bg-[rgb(var(--muted))]" />
      <div className="mb-8 h-5 w-3/4 animate-pulse rounded bg-[rgb(var(--muted))]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="flex flex-col gap-3 rounded-2xl border border-[rgb(var(--border))] p-5"
          >
            <div className="h-10 w-10 animate-pulse rounded-lg bg-[rgb(var(--muted))]" />
            <div className="h-5 w-1/2 animate-pulse rounded bg-[rgb(var(--muted))]" />
            <div className="h-12 w-full animate-pulse rounded bg-[rgb(var(--muted))]" />
            <div className="mt-auto h-4 w-1/3 animate-pulse rounded bg-[rgb(var(--muted))]" />
          </div>
        ))}
      </div>
    </div>
  );
}
