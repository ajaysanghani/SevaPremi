export default function MissionDetailLoading() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <div className="mb-6 h-4 w-28 animate-pulse rounded bg-gray-100" />
      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="h-5 w-16 animate-pulse rounded-full bg-gray-100" />
          <div className="h-5 w-20 animate-pulse rounded-full bg-gray-100" />
        </div>
        <div className="h-8 w-2/3 animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-gray-100" />
      </div>
      <div className="mt-8 space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-gray-100 bg-white p-5">
            <div className="h-4 w-32 animate-pulse rounded bg-gray-100" />
            <div className="mt-3 space-y-2">
              <div className="h-5 w-48 animate-pulse rounded bg-gray-100" />
              <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
