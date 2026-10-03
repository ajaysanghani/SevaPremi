export default function HelpLoading() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-10 text-center">
        <div className="mx-auto mb-3 h-12 w-12 animate-pulse rounded-full bg-gray-200" />
        <div className="mx-auto h-8 w-48 animate-pulse rounded-lg bg-gray-200" />
        <div className="mx-auto mt-2 h-4 w-72 animate-pulse rounded bg-gray-100" />
      </div>
      <div className="mb-10 flex justify-center gap-3">
        <div className="h-8 w-28 animate-pulse rounded-full bg-gray-100" />
        <div className="h-8 w-36 animate-pulse rounded-full bg-gray-100" />
      </div>
      <div className="space-y-12">
        {[1, 2, 3].map((i) => (
          <div key={i}>
            <div className="mb-4 h-5 w-40 animate-pulse rounded bg-gray-200" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((j) => (
                <div key={j} className="h-20 animate-pulse rounded-lg bg-gray-100" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
