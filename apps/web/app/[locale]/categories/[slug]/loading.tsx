import { HubSectionSkeleton } from '@/components/hub';

export default function CategoryHubLoading() {
  return (
    <>
      {/* Header skeleton */}
      <div className="border-b border-[rgb(var(--border))] bg-[rgb(var(--background))]">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-3" aria-hidden="true">
            <div className="h-3 w-32 rounded bg-[rgb(var(--muted))]" />
            <div className="h-8 w-64 rounded bg-[rgb(var(--muted))]" />
            <div className="h-4 w-48 rounded bg-[rgb(var(--muted))]" />
            <div className="mt-4 flex gap-3">
              <div className="h-9 w-24 rounded-full bg-[rgb(var(--muted))]" />
              <div className="h-9 w-20 rounded-full bg-[rgb(var(--muted))]" />
            </div>
          </div>
        </div>
      </div>
      <HubSectionSkeleton title="Problems" />
      <HubSectionSkeleton title="Missions" />
    </>
  );
}
