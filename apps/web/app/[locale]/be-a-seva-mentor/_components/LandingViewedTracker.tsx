'use client';

import { useEffect } from 'react';
import { useTrack } from '@sevapremi/analytics';

/** Fires a single `sevamentor_landing_viewed` event on mount. Renders nothing. */
export function LandingViewedTracker({ locale }: { locale: string }) {
  const track = useTrack();

  useEffect(() => {
    track({
      event: 'sevamentor_landing_viewed',
      locale,
      entity_type: 'sevamentor_landing',
      entity_id: 'be-a-seva-mentor',
      stage: 'recruitment',
      viewer_personas: [],
      referrer: typeof document !== 'undefined' ? document.referrer || null : null,
    });
  }, [locale, track]);

  return null;
}
