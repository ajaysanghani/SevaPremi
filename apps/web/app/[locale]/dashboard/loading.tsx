// Skeleton placeholder for /dashboard.
// Pure CSS — matches the ComingSoon body's max-w-2xl centred layout so
// the layout-shift on settle is minimal.

export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-20 text-center">
      <div className="mx-auto h-6 w-32 animate-pulse rounded-full bg-[rgb(var(--muted))]" />
      <div className="mx-auto mt-6 h-10 w-3/4 animate-pulse rounded-md bg-[rgb(var(--muted))]" />
      <div className="mx-auto mt-4 h-4 w-full animate-pulse rounded-md bg-[rgb(var(--muted))]" />
      <div className="mx-auto mt-2 h-4 w-5/6 animate-pulse rounded-md bg-[rgb(var(--muted))]" />
      <div className="mx-auto mt-10 h-12 w-80 animate-pulse rounded-full bg-[rgb(var(--muted))]" />
    </div>
  );
}
