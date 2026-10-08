'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { cn } from '@sevapremi/ui';

/**
 * A quiet fade-and-lift as a section comes into view.
 *
 * The hidden state is applied only after mount and only under `motion-safe`,
 * so a reader with reduced motion — or with JavaScript still loading — sees
 * the content immediately rather than a blank page. The transform is on the
 * element's own box, so nothing reflows and the layout never shifts.
 */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    setArmed(true);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShown(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hidden = armed && !shown;

  return (
    <div
      ref={ref}
      className={cn(
        'motion-safe:transition-all motion-safe:duration-500 motion-safe:ease-out',
        // `print:` wins with !important: a section the reader never scrolled to
        // must still appear on the printed handout.
        hidden
          ? 'motion-safe:translate-y-2 motion-safe:opacity-0 print:!translate-y-0 print:!opacity-100'
          : 'translate-y-0 opacity-100',
        className,
      )}
    >
      {children}
    </div>
  );
}
