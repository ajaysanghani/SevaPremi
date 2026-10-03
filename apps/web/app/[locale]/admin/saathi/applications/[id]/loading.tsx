export default function AdminSaathiApplicationDetailLoading() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 h-4 w-32 animate-pulse rounded bg-gray-100" />
      <div className="mb-2 h-8 w-1/2 animate-pulse rounded bg-gray-200" />
      <div className="mb-8 h-4 w-2/3 animate-pulse rounded bg-gray-100" />
      <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
        <div className="aspect-square w-full animate-pulse rounded-lg bg-gray-100 lg:w-[200px]" />
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-gray-50" />
          ))}
        </div>
      </div>
    </div>
  );
}
