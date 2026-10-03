export default function MissionReplicateLoading() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="mb-8 space-y-2">
        <div className="h-3 w-32 animate-pulse rounded bg-gray-100" />
        <div className="h-7 w-64 animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
      </div>
      <div className="space-y-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-1.5">
            <div className="h-4 w-32 animate-pulse rounded bg-gray-100" />
            <div className="h-10 w-full animate-pulse rounded-lg bg-gray-100" />
          </div>
        ))}
        <div className="h-11 w-52 animate-pulse rounded-md bg-gray-100" />
      </div>
    </div>
  );
}
