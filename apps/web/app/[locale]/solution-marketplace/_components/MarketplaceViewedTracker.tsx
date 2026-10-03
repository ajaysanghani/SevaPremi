'use client';

import { useEffect } from 'react';
import { useTrack } from '@sevapremi/analytics';

export function MarketplaceViewedTracker({ locale }: { locale: string }) {
  const track = useTrack();
  useEffect(() => {
    track({
      event: 'marketplace_view',
      locale,
      entity_type: 'page',
      entity_id: 'solution-marketplace',
      stage: 'solution_marketplace',
      viewer_personas: [],
    });
  }, [locale, track]);
  return null;
}
