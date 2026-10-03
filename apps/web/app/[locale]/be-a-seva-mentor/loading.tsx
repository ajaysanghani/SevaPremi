export default function BeASevaMentorLoading() {
  return (
    <div className="bg-sevapremi-khadi">
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="bg-sevapremi-terracotta/15 mb-5 h-6 w-28 animate-pulse rounded-full" />
        <div className="bg-sevapremi-indigoDeep/10 mb-4 h-12 w-3/4 animate-pulse rounded-lg" />
        <div className="bg-sevapremi-indigoDeep/10 mb-2 h-5 w-2/3 animate-pulse rounded" />
        <div className="bg-sevapremi-indigoDeep/5 mb-2 h-4 w-full animate-pulse rounded" />
        <div className="bg-sevapremi-indigoDeep/5 mb-10 h-4 w-5/6 animate-pulse rounded" />
        <div className="mb-12 flex flex-wrap gap-2.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="bg-sevapremi-indigoDeep/5 h-8 w-40 animate-pulse rounded-full"
            />
          ))}
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-sevapremi-indigoDeep/5 h-44 animate-pulse rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
