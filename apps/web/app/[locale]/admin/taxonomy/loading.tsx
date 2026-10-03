export default function TaxonomyQueueLoading() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-6 h-7 w-48 animate-pulse rounded bg-gray-100" />
      <div className="space-y-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-xl bg-gray-100" />
        ))}
      </div>
    </div>
  );
}
