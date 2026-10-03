export default function LocalCircleDetailLoading() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <div className="h-4 w-24 animate-pulse rounded bg-[rgb(var(--muted))]" />
      <div className="mt-6 space-y-3">
        <div className="h-3 w-20 animate-pulse rounded bg-[rgb(var(--muted))]" />
        <div className="h-8 w-72 animate-pulse rounded-lg bg-[rgb(var(--muted))]" />
        <div className="h-4 w-full animate-pulse rounded bg-[rgb(var(--muted))]" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-[rgb(var(--muted))]" />
      </div>
      <div className="mt-8 space-y-4">
        <div className="h-32 animate-pulse rounded-xl bg-[rgb(var(--muted))]" />
        <div className="h-24 animate-pulse rounded-xl bg-[rgb(var(--muted))]" />
      </div>
    </div>
  );
}
