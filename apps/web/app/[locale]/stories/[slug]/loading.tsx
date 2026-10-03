export default function StoryDetailLoading() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10 pb-24">
      <div className="mb-8 h-4 w-24 animate-pulse rounded bg-gray-200" />
      <div className="mt-6 h-6 w-24 animate-pulse rounded-full bg-gray-100" />
      <div className="mt-4 h-9 w-3/4 animate-pulse rounded-lg bg-gray-200" />
      <div className="mt-2 h-4 w-32 animate-pulse rounded bg-gray-100" />
      <div className="mt-6 space-y-3">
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
