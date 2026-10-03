'use client';

import { useRouter } from 'next/navigation';
import { LayoutGrid, List as ListIcon } from 'lucide-react';

type View = 'card' | 'list';

export function ViewToggle({
  currentView,
  cardHref,
  listHref,
  cardsLabel,
  listLabel,
}: {
  currentView: View;
  cardHref: string;
  listHref: string;
  cardsLabel: string;
  listLabel: string;
}) {
  const router = useRouter();

  const base =
    'inline-flex min-h-11 items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-600))]';
  const active = 'bg-[rgb(var(--foreground))] text-[rgb(var(--background))]';
  const inactive = 'text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--muted))]';

  return (
    <div className="flex overflow-hidden rounded-lg border border-[rgb(var(--border))]">
      <button
        type="button"
        onClick={() => router.push(cardHref)}
        className={`${base} ${currentView === 'card' ? active : inactive}`}
        aria-pressed={currentView === 'card'}
        aria-label={cardsLabel}
      >
        <LayoutGrid size={14} aria-hidden="true" />
        {cardsLabel}
      </button>
      <button
        type="button"
        onClick={() => router.push(listHref)}
        className={`${base} ${currentView === 'list' ? active : inactive} border-l border-[rgb(var(--border))]`}
        aria-pressed={currentView === 'list'}
        aria-label={listLabel}
      >
        <ListIcon size={14} aria-hidden="true" />
        {listLabel}
      </button>
    </div>
  );
}
