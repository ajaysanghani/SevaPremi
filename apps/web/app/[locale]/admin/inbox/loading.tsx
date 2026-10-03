export default function InboxLoading() {
  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      <aside className="w-full shrink-0 animate-pulse border-r sm:w-80">
        <div className="border-b px-4 py-3">
          <div className="h-4 w-32 rounded bg-gray-200" />
          <div className="mt-1 h-3 w-16 rounded bg-gray-100" />
        </div>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="border-b px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="h-4 w-28 rounded bg-gray-200" />
              <div className="h-4 w-14 rounded-full bg-gray-100" />
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <div className="h-3 w-20 rounded bg-gray-100" />
              <div className="h-3 w-12 rounded bg-gray-100" />
            </div>
          </div>
        ))}
      </aside>
      <main className="hidden flex-1 items-center justify-center sm:flex">
        <div className="h-4 w-40 animate-pulse rounded bg-gray-200" />
      </main>
    </div>
  );
}
