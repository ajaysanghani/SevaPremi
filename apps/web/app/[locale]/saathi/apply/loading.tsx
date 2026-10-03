export default function SaathiApplyLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-6 h-4 w-24 animate-pulse rounded bg-gray-200" />
      <div className="mb-4 h-10 w-3/4 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-2 h-4 w-full animate-pulse rounded bg-gray-100" />
      <div className="mb-12 h-4 w-2/3 animate-pulse rounded bg-gray-100" />
      <div className="space-y-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded bg-gray-100" />
        ))}
      </div>
    </div>
  );
}
