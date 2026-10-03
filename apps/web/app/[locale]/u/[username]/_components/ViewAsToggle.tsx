'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { cn } from '@sevapremi/ui';

// Owner-only "View as: You | Visitor" segmented control (UX spec — the
// single highest-trust feature of the profile UX). Flipping the mode
// navigates with a `?view=visitor` search param; the server page reads it
// and re-renders through the exact same visitor code path (server-filtered
// data, not CSS-hidden), so this control never simulates — it just asks the
// server for the other render.

export function ViewAsToggle({ active }: { active: 'owner' | 'visitor' }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setView(next: 'owner' | 'visitor') {
    const params = new URLSearchParams(searchParams.toString());
    if (next === 'visitor') params.set('view', 'visitor');
    else params.delete('view');
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const options = [
    { key: 'owner' as const, label: 'You' },
    { key: 'visitor' as const, label: 'Visitor' },
  ];

  return (
    <div
      role="group"
      aria-label="View profile as"
      className="border-border bg-surface-raised inline-flex items-center gap-0.5 rounded-full border p-1"
    >
      {options.map((option) => {
        const isActive = active === option.key;
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => setView(option.key)}
            className={cn(
              'min-h-[44px] rounded-full px-4 text-sm font-medium transition-colors',
              isActive
                ? 'bg-brand-700 text-white'
                : 'text-ink-muted hover:bg-surface-sunken hover:text-ink',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
