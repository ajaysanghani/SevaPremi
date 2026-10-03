export default function LimitReachedLoading() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="rounded-3xl border border-[rgb(var(--border))] bg-white p-7 shadow-sm sm:p-10">
        <div className="mx-auto h-14 w-14 animate-pulse rounded-2xl bg-gray-100" />
        <div className="mx-auto mt-5 h-7 w-2/3 animate-pulse rounded bg-gray-200" />
        <div className="mx-auto mt-3 h-4 w-full animate-pulse rounded bg-gray-100" />
        <div className="mx-auto mt-2 h-4 w-5/6 animate-pulse rounded bg-gray-100" />
        <div className="mt-6 h-24 animate-pulse rounded-2xl bg-gray-100" />
        <div className="mx-auto mt-7 h-11 w-56 animate-pulse rounded-full bg-gray-200" />
      </div>
    </div>
  );
}
