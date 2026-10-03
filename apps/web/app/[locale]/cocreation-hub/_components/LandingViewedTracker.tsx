'use client';

import { useEffect } from 'react';
import { useTrack } from '@sevapremi/analytics';

/** Fires a single `cocreation_landing_viewed` event on mount. Renders nothing. */
export function LandingViewedTracker({ locale }: { locale: string }) {
  const track = useTrack();

  useEffect(() => {
    track({
      event: 'cocreation_landing_viewed',
      locale,
      entity_type: 'cocreation_landing',
      entity_id: 'cocreation-hub',
      stage: 'recruitment',
      viewer_personas: [],
      referrer: typeof document !== 'undefined' ? document.referrer || null : null,
    });
  }, [locale, track]);

  return null;
}
