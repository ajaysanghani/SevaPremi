export default function AdminSaathiApplicationsLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-2 h-8 w-1/2 animate-pulse rounded bg-gray-200" />
      <div className="mb-8 h-4 w-2/3 animate-pulse rounded bg-gray-100" />
      <div className="mb-6 flex flex-wrap gap-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-8 w-24 animate-pulse rounded-full bg-gray-100" />
        ))}
      </div>
      <div className="space-y-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-lg bg-gray-50" />
        ))}
      </div>
    </div>
  );
}
