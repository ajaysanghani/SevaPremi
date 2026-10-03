// Dumb presentational header for a hub section — title, count, view-all link.

export type HubSectionHeaderProps = {
  title: string;
  count: number;
  viewAllHref: string;
  viewAllLabel?: string;
};

export function HubSectionHeader({
  title,
  count,
  viewAllHref,
  viewAllLabel = 'View all',
}: HubSectionHeaderProps) {
  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <h2 className="text-ink flex items-center gap-2 text-base font-semibold">
        {title}
        {count > 0 && (
          <span className="bg-surface-sunken text-ink-muted rounded-full px-2 py-0.5 text-xs font-medium">
            {count.toLocaleString('en-IN')}
          </span>
        )}
      </h2>
      {count > 0 && (
        <a
          href={viewAllHref}
          className="text-primary focus-visible:outline-ring text-xs font-medium hover:underline focus-visible:outline focus-visible:outline-2"
        >
          {viewAllLabel} →
        </a>
      )}
    </div>
  );
}
