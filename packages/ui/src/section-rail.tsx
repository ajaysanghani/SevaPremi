'use client';

import { useEffect, useState } from 'react';
import { EyeOff } from 'lucide-react';
import { cn } from './lib/cn';

export type SectionRailItemState = 'visible' | 'hidden' | 'empty';

export type SectionRailItem = {
  id: string;
  label: string;
  /** Owner-only dimmed states; visitors should only ever be passed 'visible' items. */
  state?: SectionRailItemState;
  /**
   * Called instead of the default anchor jump when the target section isn't
   * mounted in the DOM yet (e.g. progressive-disclosure sections that reveal
   * on demand). The caller is responsible for revealing + scrolling.
   */
  onSelect?: () => void;
};

export type SectionRailProps = {
  items: SectionRailItem[];
  className?: string;
};

/**
 * Sticky in-page section navigation for the Purpose & Contribution Profile —
 * horizontal chip rail on mobile, left rail on lg+. Plain anchor links work
 * without JS; scroll-spy active-highlighting is a client-side enhancement.
 */
export function SectionRail({ items, className }: SectionRailProps) {
  const [activeId, setActiveId] = useState<string | null>(items[0]?.id ?? null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || items.length === 0) return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const firstVisible = items.find((item) => visible.has(item.id));
        if (firstVisible) setActiveId(firstVisible.id);
      },
      { rootMargin: '-15% 0px -70% 0px', threshold: 0 },
    );

    // Some targets (Suspense-streamed sections, progressively-revealed ones)
    // don't exist in the DOM yet on this first pass — keep looking for a few
    // seconds rather than permanently skipping them for scroll-spy.
    const observed = new Set<string>();
    function observeNewElements() {
      for (const item of items) {
        if (observed.has(item.id)) continue;
        const el = document.getElementById(item.id);
        if (el) {
          observer.observe(el);
          observed.add(item.id);
        }
      }
    }
    observeNewElements();

    let intervalId: ReturnType<typeof setInterval> | undefined;
    if (observed.size < items.length) {
      intervalId = setInterval(() => {
        observeNewElements();
        if (observed.size === items.length && intervalId) clearInterval(intervalId);
      }, 300);
    }
    const stopTimeout = setTimeout(() => {
      if (intervalId) clearInterval(intervalId);
    }, 8000);

    return () => {
      observer.disconnect();
      if (intervalId) clearInterval(intervalId);
      clearTimeout(stopTimeout);
    };
  }, [items]);

  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Profile sections"
      className={cn(
        'sticky top-[var(--header-h)] z-10 lg:top-[calc(var(--header-h)+1.5rem)]',
        className,
      )}
    >
      <ul className="bg-surface/95 -mx-4 flex gap-1.5 overflow-x-auto px-4 py-2 backdrop-blur-sm lg:mx-0 lg:flex-col lg:gap-0.5 lg:bg-transparent lg:px-0 lg:py-0 lg:backdrop-blur-none">
        {items.map((item) => {
          const isActive = item.id === activeId;
          const isDimmed = item.state === 'hidden' || item.state === 'empty';
          return (
            <li key={item.id} className="shrink-0">
              <a
                href={`#${item.id}`}
                aria-current={isActive ? 'location' : undefined}
                onClick={
                  item.onSelect
                    ? (e) => {
                        e.preventDefault();
                        item.onSelect?.();
                      }
                    : undefined
                }
                className={cn(
                  'flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-medium transition-colors lg:w-full lg:rounded-lg',
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-ink-muted hover:bg-surface-sunken hover:text-ink',
                  isDimmed && 'border-border border border-dashed',
                )}
              >
                {isDimmed && <EyeOff size={13} aria-hidden="true" className="shrink-0" />}
                <span>{item.label}</span>
                {item.state === 'hidden' && (
                  <span className="sr-only"> (hidden from visitors)</span>
                )}
                {item.state === 'empty' && <span className="sr-only"> (empty)</span>}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
