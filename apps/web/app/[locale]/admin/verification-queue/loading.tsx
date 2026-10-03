export default function VerificationQueueLoading() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-2 h-8 w-72 animate-pulse rounded bg-gray-200" />
      <div className="mb-6 h-4 w-96 animate-pulse rounded bg-gray-100" />
      <div className="mb-6 flex gap-3">
        <div className="h-9 w-40 animate-pulse rounded-full bg-gray-100" />
        <div className="h-9 w-20 animate-pulse rounded-full bg-gray-100" />
      </div>
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-lg border border-gray-100 bg-white p-5">
            <div className="mb-3 flex justify-between">
              <div className="h-5 w-2/3 animate-pulse rounded bg-gray-200" />
              <div className="h-5 w-20 animate-pulse rounded-full bg-amber-100" />
            </div>
            <div className="mb-3 h-12 w-full animate-pulse rounded bg-gray-100" />
            <div className="mb-4 flex gap-1">
              <div className="h-4 w-16 animate-pulse rounded-full bg-gray-100" />
              <div className="h-4 w-20 animate-pulse rounded-full bg-gray-100" />
            </div>
            <div className="flex gap-2 border-t border-gray-100 pt-3">
              <div className="h-11 w-28 animate-pulse rounded-md bg-emerald-100" />
              <div className="h-11 w-24 animate-pulse rounded-md bg-rose-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
