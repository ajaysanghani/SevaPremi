'use client';

import { useEffect } from 'react';
import { useTrack } from '@sevapremi/analytics';

// Shared by the /solution-experts + /solution-innovators directory lists.
// One event per mount; re-fires when the result count changes.
export function DirectoryViewedTracker({
  locale,
  kind,
  resultCount,
}: {
  locale: string;
  kind: 'expert' | 'innovator';
  resultCount: number;
}) {
  const track = useTrack();
  useEffect(() => {
    track({
      event: 'marketplace_directory_viewed',
      locale,
      entity_type: 'page',
      entity_id: kind === 'expert' ? 'solution-experts' : 'solution-innovators',
      stage: 'solution_marketplace',
      viewer_personas: [],
      facet_kind: kind,
      result_count: resultCount,
    });
  }, [track, locale, kind, resultCount]);
  return null;
}
