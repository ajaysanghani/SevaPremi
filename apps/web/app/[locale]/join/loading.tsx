export default function Loading() {
  return (
    <div className="bg-surface-sunken flex min-h-[calc(100svh-var(--header-h))] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md animate-pulse space-y-4">
        <div className="bg-surface-raised mx-auto h-9 w-40 rounded-full" />
        <div className="bg-surface-raised mx-auto h-9 w-3/4 rounded-md" />
        <div className="bg-surface-raised h-72 w-full rounded-3xl" />
      </div>
    </div>
  );
}
