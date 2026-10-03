export default function FeatureRequestDetailLoading() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="mb-8 h-4 w-32 animate-pulse rounded bg-gray-200" />
      <div className="mb-3 flex gap-2">
        <div className="h-5 w-16 animate-pulse rounded-full bg-gray-100" />
        <div className="h-5 w-20 animate-pulse rounded bg-gray-100" />
      </div>
      <div className="mb-6 h-8 w-3/4 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-6 space-y-2 border-t border-gray-100 pt-6">
        <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-gray-100" />
      </div>
      <div className="mb-10 h-9 w-28 animate-pulse rounded-full bg-gray-100" />
      <div className="h-5 w-24 animate-pulse rounded bg-gray-200" />
      <div className="mt-4 h-24 animate-pulse rounded-lg bg-gray-50" />
    </div>
  );
}
