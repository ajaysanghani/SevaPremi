import { ShieldCheck, Lightbulb, Star } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { FacetCardData } from '@/lib/marketplace/facet-display';

const KIND_META = {
  expert: {
    basePath: '/solution-experts',
    Icon: ShieldCheck,
    iconClass: 'text-emerald-600',
    ring: 'bg-emerald-50 text-emerald-700',
  },
  innovator: {
    basePath: '/solution-innovators',
    Icon: Lightbulb,
    iconClass: 'text-amber-500',
    ring: 'bg-amber-50 text-amber-700',
  },
} as const;

export function FacetCard({ card, kind }: { card: FacetCardData; kind: 'expert' | 'innovator' }) {
  const meta = KIND_META[kind];
  const { Icon } = meta;
  return (
    <Link
      href={`${meta.basePath}/${card.username}` as never}
      className="group flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-[rgb(var(--brand-300))] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
    >
      <div className="flex items-start gap-3">
        <span
          className={`grid size-11 shrink-0 place-items-center rounded-full text-sm font-semibold ${meta.ring}`}
          aria-hidden="true"
        >
          {card.initials}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sevapremi-ink truncate text-sm font-semibold">
              {card.displayName}
            </h3>
            {card.featured && (
              <Star className="text-saffron-500 h-3.5 w-3.5 shrink-0" aria-label="Featured" />
            )}
          </div>
          <p className="truncate text-xs text-gray-500">@{card.username}</p>
        </div>
        <Icon className={`h-5 w-5 shrink-0 ${meta.iconClass}`} aria-hidden="true" />
      </div>

      {card.headline && <p className="mt-3 line-clamp-2 text-sm text-gray-600">{card.headline}</p>}

      {card.tags.length > 0 && (
        <ul className="mt-auto flex flex-wrap gap-1.5 pt-3" role="list">
          {card.tags.slice(0, 3).map((tag) => (
            <li
              key={tag}
              className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600"
            >
              {tag}
            </li>
          ))}
        </ul>
      )}
    </Link>
  );
}
