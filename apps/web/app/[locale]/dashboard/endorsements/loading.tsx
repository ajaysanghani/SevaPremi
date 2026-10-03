export default function Loading() {
  return (
    <div className="border-border bg-surface-raised animate-pulse rounded-2xl border p-6 shadow-sm sm:p-8">
      <div className="bg-surface-sunken h-6 w-44 rounded-full" />
      <div className="bg-surface-sunken mt-3 h-4 w-3/4 rounded-md" />
      <div className="bg-surface-sunken mt-6 h-28 w-full rounded-xl" />
    </div>
  );
}
