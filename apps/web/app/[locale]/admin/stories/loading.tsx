export default function AdminStoriesLoading() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8 h-8 w-32 animate-pulse rounded bg-[rgb(var(--muted))]" />
      <div className="mb-6 flex gap-4 border-b border-[rgb(var(--border))] pb-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-5 w-24 animate-pulse rounded bg-[rgb(var(--muted))]" />
        ))}
      </div>
      <ul className="divide-y divide-[rgb(var(--border))]">
        {[1, 2, 3, 4, 5].map((i) => (
          <li key={i} className="py-4">
            <div className="flex gap-3">
              <div className="flex-1 space-y-2">
                <div className="h-3 w-20 animate-pulse rounded bg-[rgb(var(--muted))]" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-[rgb(var(--muted))]" />
                <div className="h-3 w-40 animate-pulse rounded bg-[rgb(var(--muted))]" />
              </div>
              <div className="h-8 w-24 animate-pulse rounded-lg bg-[rgb(var(--muted))]" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
