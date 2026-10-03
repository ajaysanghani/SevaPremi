export default function NewInspirationLoading() {
  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <div className="mb-1 h-3 w-16 animate-pulse rounded bg-gray-100" />
      <div className="mb-1 h-8 w-56 animate-pulse rounded-lg bg-gray-200" />
      <div className="mb-8 h-4 w-80 animate-pulse rounded bg-gray-100" />
      <div className="mb-1 h-4 w-24 animate-pulse rounded bg-gray-200" />
      <div className="flex gap-2">
        <div className="h-10 flex-1 animate-pulse rounded-md bg-gray-100" />
        <div className="h-10 w-32 animate-pulse rounded-md bg-gray-200" />
      </div>
    </div>
  );
}
