import { ChevronDown, List } from 'lucide-react';

export type JumpOption = {
  /** Matches the `id` of the section it jumps to. */
  slug: string;
  label: string;
  count?: number;
};

export type FilterRailProps = {
  options: ReadonlyArray<JumpOption>;
  /** Aria label for the wrapping landmark. */
  ariaLabel: string;
  heading?: string;
};

/**
 * Left-rail category list. Each row is an in-page anchor, not a query-string
 * filter: reading `searchParams` would make the page render on every request
 * instead of being served static from the CDN.
 *
 *  • lg+ : sticky aside on the left of the page content
 *  • <lg : <details> drawer that collapses by default
 */
export function FilterRail({ options, ariaLabel, heading = 'Categories' }: FilterRailProps) {
  return (
    <>
      <details
        className="group mb-4 rounded-2xl border border-[rgb(var(--border))] bg-white shadow-sm lg:hidden"
        aria-label={ariaLabel}
      >
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-[rgb(var(--foreground))]">
          <span className="inline-flex items-center gap-2">
            <List size={16} aria-hidden="true" />
            {heading}
          </span>
          <ChevronDown
            size={18}
            aria-hidden="true"
            className="transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="border-t border-[rgb(var(--border))] px-4 py-4">
          <JumpList options={options} />
        </div>
      </details>

      <nav
        aria-label={ariaLabel}
        className="hidden lg:sticky lg:top-24 lg:block lg:w-60 lg:shrink-0 lg:self-start"
      >
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
          {heading}
        </h2>
        <JumpList options={options} />
      </nav>
    </>
  );
}

function JumpList({ options }: { options: ReadonlyArray<JumpOption> }) {
  return (
    <ul className="space-y-1">
      {options.map((opt) => (
        <li key={opt.slug}>
          <a
            href={`#${opt.slug}`}
            className="flex min-h-[44px] items-center rounded-lg px-2.5 py-1.5 text-sm text-[rgb(var(--foreground))] transition hover:bg-[rgb(var(--muted))]"
          >
            <span className="flex-1 truncate">{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span className="ml-1.5 text-xs opacity-70">{opt.count}</span>
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}
