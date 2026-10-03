'use client';

import { usePostHog } from 'posthog-js/react';
import { useCallback } from 'react';
import type { TrackEvent } from './track';

export function useTrack() {
  const posthog = usePostHog();
  return useCallback(
    (payload: TrackEvent) => {
      if (!posthog) return;
      posthog.capture(payload.event, payload);
    },
    [posthog],
  );
}
