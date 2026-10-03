export default function SamajVikasFormatLoading() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="h-4 w-32 animate-pulse rounded bg-gray-100" />
      <div className="mt-4 space-y-2">
        <div className="size-12 animate-pulse rounded-full bg-gray-100" />
        <div className="h-8 w-56 animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-80 animate-pulse rounded bg-gray-100" />
      </div>
      <div className="mt-8 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-100" />
        ))}
      </div>
    </div>
  );
}
