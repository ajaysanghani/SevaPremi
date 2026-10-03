export default function KidsZeroMobilePhoneLoading() {
  return (
    <div className="bg-surface">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="bg-sevapremi-terracotta/15 mb-5 h-7 w-64 animate-pulse rounded-full" />
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <div className="mb-6 flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="bg-sevapremi-indigoDeep/5 h-11 w-28 animate-pulse rounded-full"
                />
              ))}
            </div>
            <div className="bg-sevapremi-indigoDeep/10 mb-4 h-12 w-full animate-pulse rounded-lg" />
            <div className="bg-sevapremi-indigoDeep/10 mb-6 h-12 w-3/4 animate-pulse rounded-lg" />
            <div className="bg-sevapremi-indigoDeep/5 mb-2 h-5 w-full animate-pulse rounded" />
            <div className="bg-sevapremi-indigoDeep/5 mb-8 h-5 w-5/6 animate-pulse rounded" />
            <div className="bg-sevapremi-terracotta/15 h-12 w-64 animate-pulse rounded-full" />
          </div>
          <div className="space-y-4">
            <div className="bg-sevapremi-indigoDeep/5 h-40 animate-pulse rounded-2xl" />
            <div className="bg-sevapremi-terracotta/10 h-44 animate-pulse rounded-2xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
