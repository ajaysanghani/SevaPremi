'use client';

import { useEffect } from 'react';
import { useTrack } from '@sevapremi/analytics';

type Props = {
  locale: string;
  sort: string;
  price?: string;
  verified: boolean;
  hasCircles: boolean;
  resultCount: number;
};

export function GalleryViewedTracker({
  locale,
  sort,
  price,
  verified,
  hasCircles,
  resultCount,
}: Props) {
  const track = useTrack();
  useEffect(() => {
    // One event per filtered view; re-fires when the URL facets change (new mount).
    track({
      event: 'facet_filter',
      locale,
      entity_type: 'page',
      entity_id: 'solution-blueprints',
      stage: 'solution_marketplace',
      viewer_personas: [],
      sort,
      price: price ?? 'any',
      verified,
      has_circles: hasCircles,
      result_count: resultCount,
    });
  }, [track, locale, sort, price, verified, hasCircles, resultCount]);
  return null;
}
