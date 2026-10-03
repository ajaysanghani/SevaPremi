'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from './lib/cn';

const ARROW_CLASS =
  'absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-saffron-200 bg-surface-raised/95 text-ink shadow-md backdrop-blur transition-opacity hover:bg-saffron-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-0 md:grid';

export type RailProps = {
  children: ReactNode;
  prevLabel: string;
  nextLabel: string;
  /** Wires the inner <ul> to the section heading for a11y. */
  listLabelledBy?: string;
  /** Fires once, when the rail first scrolls into view. */
  onView?: () => void;
  /** Fires when a card (closest `[data-card-id]`) is clicked. */
  onCardClick?: (card: HTMLElement) => void;
  className?: string;
};

/**
 * Horizontal scroll-snap rail with desktop prev/next arrows. Purely
 * presentational: it knows nothing about analytics or routing — callers pass
 * `onView` / `onCardClick` to wire those in @sevapremi/web.
 */
export function Rail({
  children,
  prevLabel,
  nextLabel,
  listLabelledBy,
  onView,
  onCardClick,
  className,
}: RailProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const viewedRef = useRef(false);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  // Enable each arrow only when there is content to scroll toward.
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const update = () => {
      setCanPrev(el.scrollLeft > 8);
      setCanNext(el.scrollLeft < el.scrollWidth - el.clientWidth - 8);
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  // Fire onView once when the rail enters the viewport.
  useEffect(() => {
    const el = listRef.current;
    if (!el || !onView || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !viewedRef.current) {
          viewedRef.current = true;
          onView();
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [onView]);

  function handleClick(e: React.MouseEvent<HTMLUListElement>) {
    if (!onCardClick) return;
    const card = (e.target as HTMLElement | null)?.closest('[data-card-id]') as HTMLElement | null;
    if (card) onCardClick(card);
  }

  function scroll(dir: 'prev' | 'next') {
    const el = listRef.current;
    if (!el) return;
    const cardWidth = el.firstElementChild
      ? (el.firstElementChild as HTMLElement).offsetWidth + 16
      : 280;
    el.scrollBy({ left: dir === 'next' ? cardWidth : -cardWidth, behavior: 'smooth' });
  }

  return (
    <div className={cn('relative', className)}>
      <ul
        ref={listRef}
        role="list"
        aria-labelledby={listLabelledBy}
        onClick={handleClick}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>

      <button
        type="button"
        onClick={() => scroll('prev')}
        aria-label={prevLabel}
        disabled={!canPrev}
        className={cn(ARROW_CLASS, 'left-0')}
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => scroll('next')}
        aria-label={nextLabel}
        disabled={!canNext}
        className={cn(ARROW_CLASS, 'right-0')}
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}
