export default function EditBlueprintLoading() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="mb-6 h-4 w-32 animate-pulse rounded bg-gray-100" />
      <div className="mb-2 h-8 w-48 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-8 h-4 w-full max-w-md animate-pulse rounded bg-gray-100" />
      <div className="space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="rounded-xl border border-gray-200 p-4">
            <div className="mb-2 h-4 w-40 animate-pulse rounded bg-gray-200" />
            <div className="mb-3 h-3 w-64 max-w-full animate-pulse rounded bg-gray-100" />
            <div className="h-20 w-full animate-pulse rounded-md bg-gray-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
