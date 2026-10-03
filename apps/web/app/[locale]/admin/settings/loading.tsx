export default function AdminSettingsLoading() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="h-8 w-40 animate-pulse rounded bg-gray-200" />
      <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-gray-100" />
      <div className="mt-6 space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-gray-100" />
        ))}
      </div>
    </div>
  );
}
