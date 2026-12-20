'use client';

import { useEffect } from 'react';
import { useMissionTrack } from './analytics';

export function LandingViewedTracker({ locale }: { locale: string }) {
  const track = useMissionTrack(locale);
  useEffect(() => track('mission_landing_viewed'), [track]);
  return null;
}
