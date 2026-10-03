export default function SolutionDetailLoading() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="mb-6 h-4 w-32 animate-pulse rounded bg-gray-100" />
      <div className="mb-3 flex gap-2">
        <div className="h-5 w-20 animate-pulse rounded-full bg-gray-100" />
        <div className="h-5 w-24 animate-pulse rounded-full bg-gray-100" />
      </div>
      <div className="mb-4 h-8 w-3/4 animate-pulse rounded bg-gray-200" />
      <div className="mb-6 space-y-2">
        <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-11/12 animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-9/12 animate-pulse rounded bg-gray-100" />
      </div>
      <div className="mb-6 border-t border-gray-100 pt-6">
        <div className="mb-3 h-3 w-32 animate-pulse rounded bg-gray-200" />
        <div className="space-y-2">
          <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
          <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-gray-100" />
        </div>
      </div>
      <div className="mb-8 grid grid-cols-1 gap-4 rounded-lg border border-gray-100 p-5 sm:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i}>
            <div className="mb-1 h-3 w-20 animate-pulse rounded bg-gray-200" />
            <div className="h-4 w-32 animate-pulse rounded bg-gray-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
