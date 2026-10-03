export default function LocalitySlugLoading() {
  return (
    <div className="bg-white">
      <section className="border-b border-gray-100 bg-gradient-to-b from-emerald-50/40 to-white">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="mb-3 h-3 w-48 animate-pulse rounded bg-gray-100" />
          <div className="mb-4 flex items-start gap-4">
            <div className="h-12 w-12 animate-pulse rounded-2xl bg-emerald-100" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-24 animate-pulse rounded bg-emerald-100" />
              <div className="h-9 w-2/3 animate-pulse rounded-lg bg-gray-200" />
              <div className="h-4 w-72 animate-pulse rounded bg-gray-100" />
            </div>
          </div>
          <div className="flex gap-3">
            <div className="h-11 w-44 animate-pulse rounded-md bg-emerald-200" />
            <div className="h-11 w-44 animate-pulse rounded-md bg-gray-100" />
          </div>
        </div>
      </section>
      <section className="border-b border-gray-100">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
            <div className="space-y-3">
              <div className="h-3 w-24 animate-pulse rounded bg-gray-100" />
              <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-gray-100" />
              <div className="h-4 w-4/6 animate-pulse rounded bg-gray-100" />
            </div>
            <div className="space-y-3">
              <div className="h-3 w-32 animate-pulse rounded bg-gray-100" />
              <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
              <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
              <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex gap-2 border-b border-gray-200">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-10 w-32 animate-pulse rounded bg-gray-100" />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-9 w-24 animate-pulse rounded-full bg-gray-100" />
          ))}
        </div>
      </section>
    </div>
  );
}
