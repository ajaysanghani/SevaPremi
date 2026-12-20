'use client';

import { useCallback } from 'react';
import { useTrack } from '@sevapremi/analytics';

type MissionEvent =
  | 'mission_landing_viewed'
  | 'mission_cta_clicked'
  | 'mission_foundation_opened'
  | 'mission_form_started'
  | 'mission_form_step_completed'
  | 'mission_form_submitted'
  | 'mission_payment_initiated'
  | 'mission_payment_succeeded'
  | 'mission_payment_failed'
  | 'mission_pdf_downloaded';

/** Event names and fixed labels only: nothing a visitor types may be passed here. */
export function useMissionTrack(locale: string) {
  const track = useTrack();
  return useCallback(
    (event: MissionEvent, props: Record<string, string | number> = {}) =>
      track({
        event,
        locale,
        entity_type: 'mission_landing',
        entity_id: 'mission-to-movement',
        stage: 'mission',
        viewer_personas: [],
        ...props,
      }),
    [locale, track],
  );
}
