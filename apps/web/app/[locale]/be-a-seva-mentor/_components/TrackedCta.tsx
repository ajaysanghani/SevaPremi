'use client';

import type { ReactNode, MouseEvent } from 'react';
import { Link } from '@/i18n/routing';
import { useTrack } from '@sevapremi/analytics';

type Kind = 'route' | 'anchor' | 'external';

type TrackedCtaProps = {
  /** For 'route': an app path (locale added by i18n Link). For 'anchor': '#id'. For 'external': full URL / mailto. */
  href: string;
  kind: Kind;
  locale: string;
  /** Identifies which CTA fired — surfaced in analytics as cta_id. */
  ctaId: string;
  /** Where on the page the CTA sits — hero | inline | closing | sticky | express-interest. */
  ctaPosition: string;
  className?: string;
  children: ReactNode;
  newTab?: boolean;
};

/**
 * A single client wrapper for every tracked call-to-action on the SevaMentor
 * landing. Fires `sevamentor_cta_clicked` with full BaseEventProps, then:
 *  - 'route'    → navigates via the locale-aware <Link>
 *  - 'anchor'   → smooth-scrolls to the in-page target
 *  - 'external' → opens the URL / mailto / wa.me link
 */
export function TrackedCta({
  href,
  kind,
  locale,
  ctaId,
  ctaPosition,
  className,
  children,
  newTab,
}: TrackedCtaProps) {
  const track = useTrack();

  function fire() {
    track({
      event: 'sevamentor_cta_clicked',
      locale,
      entity_type: 'sevamentor_landing',
      entity_id: 'be-a-seva-mentor',
      stage: 'recruitment',
      viewer_personas: [],
      cta_id: ctaId,
      cta_position: ctaPosition,
    });
  }

  if (kind === 'route') {
    return (
      <Link href={href} className={className} onClick={fire}>
        {children}
      </Link>
    );
  }

  function onAnchorClick(e: MouseEvent<HTMLAnchorElement>) {
    fire();
    if (kind === 'anchor' && typeof document !== 'undefined') {
      const id = href.replace(/^#/, '');
      // Prefer the on-screen element: streaming-SSR can leave a hidden
      // duplicate-id template that getElementById would resolve first.
      const matches = document.querySelectorAll(`[id="${id}"]`);
      let target: HTMLElement | null = null;
      matches.forEach((el) => {
        if (!target && (el as HTMLElement).offsetParent !== null) target = el as HTMLElement;
      });
      if (!target) target = document.getElementById(id);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // Move focus for keyboard + screen-reader users after the scroll.
        target.setAttribute('tabindex', '-1');
        (target as HTMLElement).focus({ preventScroll: true });
      }
    }
  }

  return (
    <a
      href={href}
      className={className}
      onClick={onAnchorClick}
      {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  );
}
