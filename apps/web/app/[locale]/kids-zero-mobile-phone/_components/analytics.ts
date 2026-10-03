'use client';

import { useCallback } from 'react';
import { useTrack } from '@sevapremi/analytics';
import type { SmartHumanRole } from '@sevapremi/validators';

/** `?ref=` values this campaign puts on its own shared links. */
const KNOWN_REFS = new Set<string>(['whatsapp', 'copy', 'qr']);

/** Full BaseEventProps for every event fired from this landing. */
function base(locale: string) {
  return {
    locale,
    entity_type: 'campaign_landing',
    entity_id: 'kids-zero-mobile-phone',
    stage: 'awareness',
    // Anonymous share-traffic landing: no signed-in persona is known here.
    viewer_personas: [] as string[],
  };
}

export function useLandingViewed(locale: string) {
  const track = useTrack();
  return useCallback(() => {
    const raw = new URLSearchParams(window.location.search).get('ref');
    track({
      event: 'landing_viewed',
      ...base(locale),
      ref: raw && KNOWN_REFS.has(raw) ? raw : raw ? 'other' : null,
      // Origin only — a full same-site referrer can carry another page's query string.
      referrer: document.referrer ? new URL(document.referrer).origin : null,
    });
  }, [locale, track]);
}

export function useCtaClicked(locale: string) {
  const track = useTrack();
  return useCallback(
    (ctaId: string, role: SmartHumanRole, position: string) => {
      track({
        event: 'cta_clicked',
        ...base(locale),
        cta_id: ctaId,
        cta_position: position,
        role,
      });
    },
    [locale, track],
  );
}

export function useShareClicked(locale: string) {
  const track = useTrack();
  return useCallback(
    (channel: 'whatsapp' | 'native' | 'copy' | 'qr' | 'print') => {
      track({ event: 'share_clicked', ...base(locale), channel });
    },
    [locale, track],
  );
}
