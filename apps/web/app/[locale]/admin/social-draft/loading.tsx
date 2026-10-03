export default function SocialDraftLoading() {
  return (
    <div className="mx-auto max-w-2xl animate-pulse px-6 py-10">
      <div className="mb-6">
        <div className="h-6 w-48 rounded bg-gray-200" />
        <div className="mt-2 h-4 w-full rounded bg-gray-100" />
      </div>
      <div className="space-y-5">
        <div className="h-10 rounded bg-gray-100" />
        <div className="h-48 rounded bg-gray-100" />
        <div className="h-10 rounded bg-gray-100" />
        <div className="h-11 w-48 rounded bg-gray-200" />
      </div>
    </div>
  );
}
