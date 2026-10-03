'use client';

/**
 * IntroDeck — the public, first-time-visitor tour shell.
 *
 * Renders an auth-aware set of vertically-snapped slides (see getIntroSlides)
 * with prev/next nav, keyboard handling (↑↓←→ PgUp PgDn Space Home End), swipe
 * (native scroll-snap on touch), URL-hash deep linking (#s12), a segmented
 * top progress bar, and an IntersectionObserver that keeps the slide counter
 * + dark-tone nav flip in sync with the actual scroll position.
 *
 * Slide bodies live in ./intro-slides.tsx — split out so neither file exceeds
 * the size guidance in CLAUDE.md.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { cn } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { Slide, getIntroSlides } from './intro-slides';

export function IntroDeck({ authed }: { authed: boolean }) {
  const slides = useMemo(() => getIntroSlides(authed), [authed]);
  const total = slides.length;

  const deckRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [onDark, setOnDark] = useState(false);

  const goTo = useCallback((i: number) => {
    const root = deckRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>('[data-slide]'));
    const clamped = Math.max(0, Math.min(els.length - 1, i));
    els[clamped]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  // Keyboard nav
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      switch (e.key) {
        case 'ArrowDown':
        case 'ArrowRight':
        case 'PageDown':
        case ' ':
          e.preventDefault();
          goTo(current + 1);
          break;
        case 'ArrowUp':
        case 'ArrowLeft':
        case 'PageUp':
          e.preventDefault();
          goTo(current - 1);
          break;
        case 'Home':
          e.preventDefault();
          goTo(0);
          break;
        case 'End':
          e.preventDefault();
          goTo(total - 1);
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, goTo, total]);

  // IntersectionObserver — keep counter + tone in sync with native scroll
  useEffect(() => {
    const root = deckRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>('[data-slide]'));
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting && en.intersectionRatio > 0.55) {
            const idx = els.indexOf(en.target as HTMLElement);
            if (idx !== -1) {
              setCurrent(idx);
              setOnDark((en.target as HTMLElement).dataset.dark === '1');
              try {
                history.replaceState(null, '', `#s${idx + 1}`);
              } catch {
                // ignore — replaceState fails inside some sandboxed iframes
              }
            }
          }
        }
      },
      { root, threshold: [0.55] },
    );
    els.forEach((s) => io.observe(s));

    // Honour a deep-link hash on first mount, clamped to the available slides.
    const m = (typeof location !== 'undefined' ? location.hash : '').match(/^#s(\d+)$/);
    if (m) {
      const i = Math.min(total - 1, parseInt(m[1] ?? '', 10) - 1);
      if (!Number.isNaN(i) && i > 0) setTimeout(() => goTo(i), 40);
    }
    return () => io.disconnect();
  }, [goTo, total]);

  const isFirst = current === 0;
  const isLast = current === total - 1;

  const ctl = cn(
    'pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border shadow-sm transition disabled:cursor-not-allowed disabled:opacity-30',
    onDark
      ? 'border-white/20 bg-white/10 text-white hover:bg-white hover:text-brand-800'
      : 'border-brand-700/15 bg-white text-brand-800 hover:bg-brand-800 hover:text-white',
  );

  return (
    <div className="bg-surface fixed inset-0 z-[60] overflow-hidden">
      {/* Segmented progress — top edge, adapts to the active slide's tone. */}
      <div
        className="pointer-events-none fixed left-2 right-14 top-0 z-[70] flex gap-1 pt-2"
        aria-hidden="true"
      >
        {slides.map((s, i) => (
          <span
            key={s.key}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors duration-300',
              i <= current ? 'bg-saffron-500' : onDark ? 'bg-white/25' : 'bg-brand-900/10',
            )}
          />
        ))}
      </div>

      {/* Exit the tour */}
      <Link href="/" aria-label="Close intro" className={cn('fixed right-3 top-2.5 z-[70]', ctl)}>
        <X className="h-4 w-4" aria-hidden="true" />
      </Link>

      {/* Scroll container — scrollbar hidden via Tailwind arbitrary variants */}
      <div
        ref={deckRef}
        className="h-full snap-y snap-mandatory overflow-y-scroll overscroll-contain scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-roledescription="carousel"
        aria-label="SevaPremi introduction"
      >
        {slides.map((s, i) => (
          <Slide
            key={s.key}
            index={i + 1}
            total={total}
            tone={s.tone}
            label={s.label}
            active={i === current}
          >
            {s.render()}
          </Slide>
        ))}
      </div>

      {/* Fixed prev / counter / next */}
      <div
        className={cn(
          'pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex items-center justify-between px-4 py-3',
          onDark
            ? 'from-brand-900/95 bg-gradient-to-t to-transparent'
            : 'from-surface/95 bg-gradient-to-t to-transparent',
        )}
      >
        <button
          type="button"
          onClick={() => goTo(current - 1)}
          disabled={isFirst}
          aria-label="Previous slide"
          title="Previous (↑ / ←)"
          className={ctl}
        >
          <ChevronUp className="h-4 w-4" aria-hidden="true" />
        </button>

        <div
          aria-live="polite"
          className={cn(
            'pointer-events-auto rounded-full border px-3.5 py-2 text-sm font-medium tabular-nums shadow-sm',
            onDark
              ? 'border-white/20 bg-white/10 text-white/70'
              : 'border-brand-700/15 text-ink-muted bg-white',
          )}
        >
          <span className={onDark ? 'font-bold text-white' : 'text-brand-800 font-bold'}>
            {String(current + 1).padStart(2, '0')}
          </span>
          <span className="mx-1.5 opacity-50">/</span>
          <span>{String(total).padStart(2, '0')}</span>
        </div>

        <button
          type="button"
          onClick={() => goTo(current + 1)}
          disabled={isLast}
          aria-label="Next slide"
          title="Next (↓ / →)"
          className={ctl}
        >
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
