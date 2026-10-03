'use client';

import { useCallback, useEffect } from 'react';
import { useTrack } from '@sevapremi/analytics';
import type { PageLanguage } from '@/lib/page-language';

/** Which page family an event belongs to. */
export type PairedPageKind = 'deck' | 'pledge';

type EventContext = { kind: PairedPageKind; locale: string; slug: string; lang: PageLanguage };

const KNOWN_REFS = new Set<string>(['whatsapp', 'copy', 'qr', 'pledge_invite']);

/** Full BaseEventProps for every deck / pledge page event. */
function baseProps({ kind, locale, slug, lang }: EventContext) {
  return {
    locale,
    entity_type: `${kind}_page`,
    entity_id: slug,
    stage: 'awareness',
    // Anonymous share-traffic landing pages: no viewer persona is known here.
    viewer_personas: [] as string[],
    page_language: lang,
  };
}

/**
 * Fires one `deck_page_viewed` / `pledge_page_viewed` on mount with the
 * `?ref=` the visitor arrived with. Reads `location.search` in an effect rather
 * than `useSearchParams`, so the page stays statically rendered. Renders nothing.
 */
export function PageViewedTracker(ctx: EventContext) {
  const track = useTrack();

  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('ref');
    track({
      event: `${ctx.kind}_page_viewed`,
      ...baseProps(ctx),
      ref: raw && KNOWN_REFS.has(raw) ? raw : raw ? 'other' : null,
      // Origin only — a full same-site referrer can carry another page's query string.
      referrer: document.referrer ? new URL(document.referrer).origin : null,
    });
    // One view per mount; ctx is static per page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track]);

  return null;
}

export type DeckShareChannel = 'whatsapp' | 'copy';
export type PledgeCta = 'take_pledge' | 'invite_nine' | 'copy';

/** A click worth recording — the value set is tied to the page family. */
export type CtaEvent =
  | { kind: 'deck'; value: DeckShareChannel }
  | { kind: 'pledge'; value: PledgeCta };

/** `deck_share_clicked { channel }` for deck pages, `pledge_cta_clicked { cta }` for pledge pages. */
export function useCtaTracker({ locale, slug, lang }: Omit<EventContext, 'kind'>) {
  const track = useTrack();
  return useCallback(
    (e: CtaEvent) => {
      const base = baseProps({ kind: e.kind, locale, slug, lang });
      if (e.kind === 'deck') track({ event: 'deck_share_clicked', ...base, channel: e.value });
      else track({ event: 'pledge_cta_clicked', ...base, cta: e.value });
    },
    [track, locale, slug, lang],
  );
}
