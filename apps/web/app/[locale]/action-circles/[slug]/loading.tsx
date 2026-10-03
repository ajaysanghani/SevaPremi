export default function ActionCircleDetailLoading() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <div className="mb-6 h-4 w-32 animate-pulse rounded bg-gray-100" />
      <div className="space-y-3">
        <div className="h-5 w-20 animate-pulse rounded-full bg-gray-100" />
        <div className="h-8 w-2/3 animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-gray-100" />
      </div>
      <div className="mt-10 rounded-xl border border-gray-100 bg-white p-6">
        <div className="h-4 w-40 animate-pulse rounded bg-gray-100" />
        <div className="mt-3 h-5 w-56 animate-pulse rounded bg-gray-100" />
      </div>
      <div className="mt-6 rounded-xl border border-gray-100 bg-white p-6">
        <div className="h-4 w-24 animate-pulse rounded bg-gray-100" />
        <div className="mt-3 flex gap-6">
          <div className="h-5 w-28 animate-pulse rounded bg-gray-100" />
          <div className="h-5 w-28 animate-pulse rounded bg-gray-100" />
        </div>
      </div>
    </div>
  );
}
