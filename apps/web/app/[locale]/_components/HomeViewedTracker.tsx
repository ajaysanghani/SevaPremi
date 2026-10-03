'use client';

import { useEffect } from 'react';
import { useTrack } from '@sevapremi/analytics';

export function HomeViewedTracker({ locale }: { locale: string }) {
  const track = useTrack();
  useEffect(() => {
    track({
      event: 'home_viewed',
      locale,
      entity_type: 'home',
      entity_id: 'index',
      stage: 'discovery',
      viewer_personas: [],
    });
  }, [locale, track]);
  return null;
}
