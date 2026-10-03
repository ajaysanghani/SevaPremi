export default function StakeholderDetailLoading() {
  return (
    <div className="px-4 py-10 sm:py-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="h-4 w-32 animate-pulse rounded bg-[rgb(var(--muted))]" />
        <div className="flex flex-wrap gap-2">
          <div className="h-7 w-28 animate-pulse rounded-full bg-[rgb(var(--muted))]" />
          <div className="h-7 w-20 animate-pulse rounded-full bg-[rgb(var(--muted))]" />
          <div className="h-7 w-32 animate-pulse rounded-full bg-[rgb(var(--muted))]" />
        </div>
        <div className="h-9 w-3/4 animate-pulse rounded bg-[rgb(var(--muted))]" />
        <div className="h-5 w-1/2 animate-pulse rounded bg-[rgb(var(--muted))]" />
        <div className="space-y-2">
          <div className="h-4 w-full animate-pulse rounded bg-[rgb(var(--muted))]" />
          <div className="h-4 w-full animate-pulse rounded bg-[rgb(var(--muted))]" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-[rgb(var(--muted))]" />
        </div>
      </div>
    </div>
  );
}
