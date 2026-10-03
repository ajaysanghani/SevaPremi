export default function NewActionCircleLoading() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <div className="mb-8">
        <div className="h-3 w-24 animate-pulse rounded bg-gray-100" />
        <div className="mt-3 h-8 w-64 animate-pulse rounded bg-gray-100" />
        <div className="mt-2 h-4 w-full animate-pulse rounded bg-gray-100" />
      </div>
      <div className="space-y-6">
        <div className="h-11 w-full animate-pulse rounded-lg bg-gray-100" />
        <div className="h-28 w-full animate-pulse rounded-lg bg-gray-100" />
        <div className="h-11 w-full animate-pulse rounded-lg bg-gray-100" />
        <div className="h-11 w-40 animate-pulse rounded-md bg-gray-100" />
      </div>
    </div>
  );
}
