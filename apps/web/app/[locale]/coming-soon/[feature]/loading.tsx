export default function ComingSoonLoading() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-20 text-center">
      <div className="mx-auto h-6 w-32 animate-pulse rounded-full bg-gray-200" />
      <div className="mx-auto mt-6 h-9 w-3/4 animate-pulse rounded-lg bg-gray-200" />
      <div className="mx-auto mt-4 h-5 w-full animate-pulse rounded bg-gray-100" />
      <div className="mx-auto mt-1 h-5 w-2/3 animate-pulse rounded bg-gray-100" />
      <div className="mx-auto mt-10 h-11 w-72 animate-pulse rounded-md bg-gray-100" />
    </div>
  );
}
