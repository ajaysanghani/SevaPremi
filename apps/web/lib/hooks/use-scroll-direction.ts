'use client';
import { useEffect, useRef, useState } from 'react';

// Don't hide nav until the user has scrolled past the primary header row.
const HIDE_THRESHOLD_PX = 56;
// Ignore micro-scrolls to avoid flicker on rubber-band / bounce.
const DEAD_ZONE_PX = 4;

/** Tracks scroll direction. Returns 'up' while within the top threshold zone. */
export function useScrollDirection(): 'up' | 'down' {
  const [direction, setDirection] = useState<'up' | 'down'>('up');
  const lastY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y < HIDE_THRESHOLD_PX) {
        setDirection('up');
        lastY.current = y;
        return;
      }
      if (Math.abs(y - lastY.current) < DEAD_ZONE_PX) return;
      setDirection(y > lastY.current ? 'down' : 'up');
      lastY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return direction;
}
