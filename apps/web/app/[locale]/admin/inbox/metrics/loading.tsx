export default function MetricsLoading() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-6">
        <div className="h-3 w-24 rounded bg-gray-100" />
        <div className="mt-2 h-6 w-56 rounded bg-gray-200" />
        <div className="mt-2 h-3 w-80 rounded bg-gray-100" />
      </div>
      <div className="overflow-hidden rounded-lg border">
        <div className="h-9 border-b bg-gray-50" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 border-b px-3 py-3 last:border-b-0">
            <div className="h-4 w-32 rounded bg-gray-200" />
            <div className="ml-auto h-4 w-12 rounded bg-gray-100" />
            <div className="h-4 w-12 rounded bg-gray-100" />
            <div className="h-4 w-14 rounded bg-gray-100" />
            <div className="h-4 w-14 rounded bg-gray-100" />
            <div className="h-4 w-14 rounded bg-gray-100" />
            <div className="h-4 w-14 rounded bg-gray-100" />
            <div className="h-4 w-14 rounded bg-gray-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
