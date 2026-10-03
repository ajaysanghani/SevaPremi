export default function SolutionBlueprintSuccessLoading() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center sm:px-6">
      <div className="mb-4 h-12 w-12 animate-pulse rounded-full bg-green-100" />
      <div className="mb-2 h-7 w-56 animate-pulse rounded bg-gray-200" />
      <div className="mb-6 h-4 w-80 animate-pulse rounded bg-gray-100" />
      <div className="mb-8 w-full max-w-md space-y-2">
        <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-11/12 animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-10/12 animate-pulse rounded bg-gray-100" />
      </div>
      <div className="flex gap-3">
        <div className="h-11 w-32 animate-pulse rounded-md bg-gray-100" />
        <div className="h-11 w-44 animate-pulse rounded-md bg-gray-200" />
      </div>
    </div>
  );
}
