'use client';

import { useEffect } from 'react';
import type { MeterPageClass, MeterTier } from '@sevapremi/validators';
import { useTrack } from '@sevapremi/analytics';
import { Link } from '@/i18n/routing';

type Props = {
  tier: MeterTier;
  pageClass: MeterPageClass | null;
  /** Internal href (locale-prefixed by <Link>); omit for the paid "no CTA" case. */
  ctaHref?: string;
  ctaLabel?: string;
};

/**
 * Fires `meter_wall_shown` on mount and `meter_upgrade_clicked` on CTA press,
 * and renders the tier-appropriate upgrade button. Kept client-side so PostHog
 * captures it against the identified viewer.
 */
export function MeterNudge({ tier, pageClass, ctaHref, ctaLabel }: Props) {
  const track = useTrack();

  useEffect(() => {
    track({
      event: 'meter_wall_shown',
      tier,
      page_class: pageClass ?? 'unknown',
      // BaseEventProps — metering isn't entity-scoped, so use stable sentinels.
      locale: '',
      entity_type: 'meter',
      entity_id: pageClass ?? 'unknown',
      stage: tier,
      viewer_personas: [],
    });
  }, [track, tier, pageClass]);

  if (!ctaHref || !ctaLabel) return null;

  return (
    <Link
      href={ctaHref as never}
      onClick={() =>
        track({
          event: 'meter_upgrade_clicked',
          tier,
          page_class: pageClass ?? 'unknown',
          locale: '',
          entity_type: 'meter',
          entity_id: pageClass ?? 'unknown',
          stage: tier,
          viewer_personas: [],
        })
      }
      className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] items-center justify-center rounded-full px-7 py-3 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
    >
      {ctaLabel}
    </Link>
  );
}
