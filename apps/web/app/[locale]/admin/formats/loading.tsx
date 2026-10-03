export default function AdminFormatsLoading() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="h-8 w-48 animate-pulse rounded bg-gray-100" />
      <div className="mt-8 space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-10 animate-pulse rounded bg-gray-100" />
        ))}
      </div>
    </div>
  );
}
