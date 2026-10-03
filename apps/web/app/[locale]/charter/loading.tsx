export default function CharterLoading() {
  return (
    <div className="bg-sevapremi-khadi min-h-screen">
      <div className="mx-auto max-w-prose px-5 py-12 sm:px-6 sm:py-16 lg:py-20">
        <div className="mb-10 sm:mb-12">
          <div className="h-10 w-3/4 animate-pulse rounded-lg bg-black/10" />
          <div className="mt-3 h-5 w-full animate-pulse rounded bg-black/5" />
          <div className="mt-6 h-1 w-16 rounded-full bg-black/10" />
        </div>
        <div className="space-y-10">
          {[1, 2, 3, 4].map((i) => (
            <div key={i}>
              <div className="mb-4 h-6 w-1/2 animate-pulse rounded bg-black/10" />
              <div className="space-y-2.5">
                <div className="h-4 w-full animate-pulse rounded bg-black/5" />
                <div className="h-4 w-full animate-pulse rounded bg-black/5" />
                <div className="h-4 w-4/5 animate-pulse rounded bg-black/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
