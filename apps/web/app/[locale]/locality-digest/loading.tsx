export default function LocalityDigestLoading() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <div className="mb-2 h-3 w-24 animate-pulse rounded bg-indigo-100" />
      <div className="mb-4 h-7 w-56 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-10 space-y-1.5">
        <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-gray-100" />
      </div>
      <div className="space-y-5">
        <div className="h-10 w-full animate-pulse rounded-md bg-gray-100" />
        <div className="h-10 w-full animate-pulse rounded-md bg-gray-100" />
        <div className="flex items-center gap-3">
          <div className="h-4 w-4 animate-pulse rounded bg-gray-100" />
          <div className="h-4 w-56 animate-pulse rounded bg-gray-100" />
        </div>
        <div className="h-11 w-full animate-pulse rounded-md bg-indigo-100" />
      </div>
    </div>
  );
}
