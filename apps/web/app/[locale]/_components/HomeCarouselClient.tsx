'use client';

import { useCallback, type ReactNode } from 'react';
import { Rail } from '@sevapremi/ui';
import { useTrack } from '@sevapremi/analytics';

/**
 * Analytics wrapper around the dumb <Rail> primitive. The Rail owns the
 * scroll-snap + arrow mechanics; this keeps PostHog (and any app concerns) in
 * apps/web — @sevapremi/ui stays analytics-free.
 */
export function HomeCarouselRail({
  kind,
  locale,
  listLabelledBy,
  prevLabel,
  nextLabel,
  children,
}: {
  kind: 'problem' | 'event' | 'story' | 'near_you';
  locale: string;
  listLabelledBy: string;
  prevLabel: string;
  nextLabel: string;
  children: ReactNode;
}) {
  const track = useTrack();

  const handleView = useCallback(() => {
    track({
      event: 'home_carousel_viewed',
      locale,
      entity_type: kind,
      entity_id: `carousel_${kind}`,
      stage: 'discovery',
      viewer_personas: [],
      kind,
    });
  }, [kind, locale, track]);

  const handleCardClick = useCallback(
    (card: HTMLElement) => {
      const entityId = card.getAttribute('data-card-id') ?? '';
      const position = parseInt(card.getAttribute('data-card-position') ?? '0', 10);
      const href = card.querySelector('a')?.getAttribute('href') ?? '';
      const entitySlug = href.split('/').pop() ?? '';
      track({
        event: 'home_carousel_card_clicked',
        locale,
        entity_type: kind,
        entity_id: entityId,
        stage: 'discovery',
        viewer_personas: [],
        kind,
        entity_slug: entitySlug,
        position,
      });
    },
    [kind, locale, track],
  );

  return (
    <Rail
      listLabelledBy={listLabelledBy}
      prevLabel={prevLabel}
      nextLabel={nextLabel}
      onView={handleView}
      onCardClick={handleCardClick}
    >
      {children}
    </Rail>
  );
}
