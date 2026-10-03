export default function AdminBlueprintOrdersLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-2 h-8 w-56 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-6 h-4 w-80 animate-pulse rounded bg-gray-100" />
      <div className="space-y-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-xl bg-gray-100" />
        ))}
      </div>
    </div>
  );
}
