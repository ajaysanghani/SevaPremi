export default function NewFeatureRequestLoading() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="mb-8 h-4 w-36 animate-pulse rounded bg-gray-200" />
      <div className="mb-2 h-7 w-64 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-8 h-4 w-80 animate-pulse rounded bg-gray-100" />
      <div className="space-y-6">
        <div>
          <div className="mb-1.5 h-4 w-12 animate-pulse rounded bg-gray-200" />
          <div className="h-9 animate-pulse rounded-md bg-gray-100" />
        </div>
        <div>
          <div className="mb-1.5 h-4 w-20 animate-pulse rounded bg-gray-200" />
          <div className="h-36 animate-pulse rounded-md bg-gray-100" />
        </div>
        <div className="flex gap-3">
          <div className="h-9 w-32 animate-pulse rounded-md bg-gray-200" />
          <div className="h-9 w-16 animate-pulse rounded bg-gray-100" />
        </div>
      </div>
    </div>
  );
}
