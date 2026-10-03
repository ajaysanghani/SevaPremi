export default function ProblemCategoriesLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-3 h-3 w-24 animate-pulse rounded bg-gray-100" />
      <div className="mb-4 h-9 w-2/3 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-12 h-5 w-1/2 animate-pulse rounded bg-gray-100" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-lg bg-gray-100" />
        ))}
      </div>
    </div>
  );
}
