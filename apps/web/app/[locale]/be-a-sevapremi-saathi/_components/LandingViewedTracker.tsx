'use client';

import { useEffect } from 'react';
import { useTrack } from '@sevapremi/analytics';

export function LandingViewedTracker({ locale }: { locale: string }) {
  const track = useTrack();

  useEffect(() => {
    track({
      event: 'saathi_landing_viewed',
      locale,
      entity_type: 'saathi_landing',
      entity_id: 'be-a-sevapremi-saathi',
      stage: 'recruitment',
      viewer_personas: [],
      referrer: typeof document !== 'undefined' ? document.referrer || null : null,
    });
  }, [locale, track]);

  return null;
}
