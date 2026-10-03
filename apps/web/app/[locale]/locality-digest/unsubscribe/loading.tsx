export default function UnsubscribeLoading() {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 px-4">
      <div className="h-6 w-36 animate-pulse rounded-lg bg-gray-200" />
      <div className="h-4 w-64 animate-pulse rounded bg-gray-100" />
      <div className="h-9 w-28 animate-pulse rounded-md bg-gray-100" />
    </div>
  );
}
