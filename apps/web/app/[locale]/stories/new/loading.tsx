export default function NewStoryLoading() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="mb-1 h-3 w-16 animate-pulse rounded bg-gray-100" />
      <div className="mb-2 h-8 w-48 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-8 h-4 w-80 animate-pulse rounded bg-gray-100" />
      <div className="space-y-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i}>
            <div className="mb-2 h-3 w-32 animate-pulse rounded bg-gray-200" />
            <div className="h-10 w-full animate-pulse rounded-md bg-gray-100" />
          </div>
        ))}
        <div>
          <div className="mb-2 h-3 w-32 animate-pulse rounded bg-gray-200" />
          <div className="h-32 w-full animate-pulse rounded-md bg-gray-100" />
        </div>
        <div className="flex gap-3">
          <div className="h-11 w-32 animate-pulse rounded-md bg-gray-100" />
          <div className="h-11 w-40 animate-pulse rounded-md bg-gray-200" />
        </div>
      </div>
    </div>
  );
}
