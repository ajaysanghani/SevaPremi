'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useTrack } from '@sevapremi/analytics';

export function ViewportTracker({
  sectionId,
  locale,
  children,
}: {
  sectionId: string;
  locale: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const fired = useRef(false);
  const track = useTrack();

  useEffect(() => {
    const node = ref.current;
    if (!node || fired.current) return;
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !fired.current) {
            fired.current = true;
            track({
              event: 'saathi_section_viewed',
              locale,
              entity_type: 'saathi_section',
              entity_id: sectionId,
              stage: 'recruitment',
              viewer_personas: [],
            });
            observer.disconnect();
          }
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [sectionId, locale, track]);

  return <div ref={ref}>{children}</div>;
}
