'use client';

import { useEffect } from 'react';
import { useLandingViewed } from './analytics';

/** Fires one `landing_viewed` on mount, carrying the `?ref=` it arrived with. */
export function LandingViewedTracker({ locale }: { locale: string }) {
  const landingViewed = useLandingViewed(locale);

  useEffect(() => {
    landingViewed();
  }, [landingViewed]);

  return null;
}
