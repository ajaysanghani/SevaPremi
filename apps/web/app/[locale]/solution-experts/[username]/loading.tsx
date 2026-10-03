export default function SolutionExpertProfileLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-5 h-4 w-24 animate-pulse rounded bg-gray-100" />
      <div className="flex items-start gap-4">
        <div className="size-16 animate-pulse rounded-full bg-gray-200" />
        <div className="flex-1">
          <div className="mb-2 h-7 w-48 animate-pulse rounded-lg bg-gray-200" />
          <div className="mb-3 h-3 w-24 animate-pulse rounded bg-gray-100" />
          <div className="h-4 w-72 max-w-full animate-pulse rounded bg-gray-100" />
        </div>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-100" />
        ))}
      </div>
      <div className="mt-8 space-y-2">
        <div className="h-3 w-full animate-pulse rounded bg-gray-100" />
        <div className="h-3 w-5/6 animate-pulse rounded bg-gray-100" />
      </div>
    </div>
  );
}
