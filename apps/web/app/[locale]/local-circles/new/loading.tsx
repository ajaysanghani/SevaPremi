export default function StartCircleLoading() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <div className="h-8 w-48 animate-pulse rounded bg-gray-100" />
      <div className="mt-3 h-4 w-80 animate-pulse rounded bg-gray-100" />
      <div className="mt-8 space-y-5">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-md bg-gray-100" />
        ))}
      </div>
    </div>
  );
}
