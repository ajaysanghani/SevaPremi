export default function AdminStakeholdersLoading() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div className="h-8 w-72 animate-pulse rounded bg-[rgb(var(--muted))]" />
      <div className="mt-2 h-4 w-64 animate-pulse rounded bg-[rgb(var(--muted))]" />
      <div className="mt-8 space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-[rgb(var(--muted))]" />
        ))}
      </div>
    </main>
  );
}
