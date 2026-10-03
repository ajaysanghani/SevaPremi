export default function AdminCoCreationHubLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-2 h-8 w-72 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-8 h-4 w-96 animate-pulse rounded bg-gray-100" />
      <div className="mb-6 flex flex-wrap gap-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-9 w-24 animate-pulse rounded-full bg-gray-100" />
        ))}
      </div>
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-36 animate-pulse rounded-xl bg-gray-100" />
        ))}
      </div>
    </div>
  );
}
