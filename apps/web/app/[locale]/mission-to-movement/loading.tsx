export default function Loading() {
  return (
    <div className="bg-sevapremi-indigoDeep min-h-screen" aria-busy="true" aria-label="Loading">
      <div className="mx-auto max-w-6xl px-4 pt-20 sm:px-6 lg:px-8">
        <div className="h-16 w-3/4 animate-pulse rounded-lg bg-white/15" />
        <div className="mt-6 h-8 w-2/3 animate-pulse rounded bg-white/10" />
        <div className="mt-10 h-12 w-64 animate-pulse rounded-full bg-white/15" />
      </div>
    </div>
  );
}
