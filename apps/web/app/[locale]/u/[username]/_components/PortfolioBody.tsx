import { ExternalLink } from 'lucide-react';
import { Chip } from '@sevapremi/ui';
import {
  PORTFOLIO_KIND_LABELS,
  type PortfolioKind,
  type PortfolioVisibility,
} from '@sevapremi/validators';

// Visitor-facing list for the Portfolio section (P4 Slice H, ADR 020).
// Pure presentation — the server page passes only rows the viewer may see
// (RLS returns public items to non-owners). Member-authored links carry
// rel="nofollow ugc" so a portfolio never becomes a link farm (SEO hard rule).

export type PortfolioItem = {
  id: string;
  kind: PortfolioKind;
  title: string;
  description: string | null;
  url: string | null;
  /** YYYY-MM-DD from the date column. */
  happened_on: string | null;
  visibility: PortfolioVisibility;
};

// "Mar 2026" — portfolio items date at month granularity; the UTC suffix keeps
// the render timezone-proof (same string on server and client).
export function formatHappenedOn(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function PortfolioBody({ items }: { items: PortfolioItem[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.id} className="bg-surface-raised rounded-2xl px-4 py-3 ring-1 ring-black/5">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="cta">{PORTFOLIO_KIND_LABELS[item.kind]}</Chip>
            {item.happened_on && (
              <span className="text-ink-muted text-xs">{formatHappenedOn(item.happened_on)}</span>
            )}
          </div>
          <p className="text-ink mt-2 text-sm font-semibold leading-snug">{item.title}</p>
          {item.description && (
            <p className="text-ink mt-1 text-sm leading-relaxed">{item.description}</p>
          )}
          {item.url && (
            <a
              href={item.url}
              target="_blank"
              rel="nofollow ugc noopener noreferrer"
              className="text-brand-700 hover:text-brand-800 mt-1 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium"
            >
              <ExternalLink size={14} aria-hidden="true" />
              View work
              <span className="sr-only"> — {item.title} (opens in a new tab)</span>
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
