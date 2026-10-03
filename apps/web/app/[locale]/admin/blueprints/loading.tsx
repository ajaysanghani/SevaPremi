export default function AdminBlueprintsLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-2 h-8 w-56 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-6 h-4 w-80 animate-pulse rounded bg-gray-100" />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-100" />
        ))}
      </div>
      <div className="h-64 w-full animate-pulse rounded-2xl bg-gray-100" />
    </div>
  );
}
