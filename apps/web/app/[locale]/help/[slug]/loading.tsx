export default function HelpArticleLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 h-4 w-24 animate-pulse rounded bg-gray-200" />
      <div className="mb-8">
        <div className="h-9 w-3/4 animate-pulse rounded-lg bg-gray-200" />
        <div className="mt-2 h-5 w-full animate-pulse rounded bg-gray-100" />
        <div className="mt-1 h-5 w-2/3 animate-pulse rounded bg-gray-100" />
        <div className="mt-3 flex gap-1.5">
          {[1, 2].map((i) => (
            <div key={i} className="h-5 w-20 animate-pulse rounded-full bg-blue-50" />
          ))}
        </div>
      </div>
      <div className="space-y-3 border-t border-gray-100 pt-6">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={`h-4 animate-pulse rounded bg-gray-100 ${i % 3 === 0 ? 'w-2/3' : 'w-full'}`}
          />
        ))}
      </div>
    </div>
  );
}
