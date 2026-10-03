export default function ProfileEditLoading() {
  return (
    <div className="bg-surface min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-xl space-y-6">
        <div className="bg-surface-sunken h-7 w-48 animate-pulse rounded" />
        <div className="bg-surface-sunken h-2.5 w-full animate-pulse rounded-full" />
        <div className="bg-surface border-border rounded-2xl border p-6 sm:p-8">
          <div className="bg-surface-sunken mb-4 h-4 w-20 animate-pulse rounded" />
          <div className="bg-surface-sunken mb-2 h-6 w-40 animate-pulse rounded" />
          <div className="mt-5 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="bg-surface-sunken h-16 w-full animate-pulse rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
