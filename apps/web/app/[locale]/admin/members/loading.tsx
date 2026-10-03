export default function AdminMembersLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="h-8 w-40 animate-pulse rounded bg-[rgb(var(--muted))]" />
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-[rgb(var(--muted))]" />
        ))}
      </div>
      <div className="mt-8 space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-12 animate-pulse rounded-lg bg-[rgb(var(--muted))]" />
        ))}
      </div>
    </div>
  );
}
