'use client';

import type { ReactNode } from 'react';
import { Link } from '@/i18n/routing';
import { useTrack } from '@sevapremi/analytics';

/**
 * One client wrapper for every tracked call-to-action on the home page. Keeps the
 * host sections as Server Components — only the link is a client island. Fires the
 * given event with full BaseEventProps + cta_id (and an optional `card` key for the
 * participate grid), then navigates via the locale-aware <Link>.
 */
export function TrackedHomeLink({
  href,
  event,
  ctaId,
  locale,
  className,
  children,
  card,
  extra,
  lang,
}: {
  href: string;
  event: string;
  ctaId: string;
  locale: string;
  className?: string;
  children: ReactNode;
  card?: string;
  /** Extra event props merged into the tracked payload (e.g. `section`, `target`). */
  extra?: Record<string, string>;
  /** HTML `lang` attribute — for a link to a page in another language. */
  lang?: string;
}) {
  const track = useTrack();
  return (
    <Link
      href={href as never}
      className={className}
      hrefLang={lang}
      onClick={() =>
        track({
          event,
          locale,
          entity_type: 'home',
          entity_id: 'index',
          stage: 'discovery',
          viewer_personas: [],
          cta_id: ctaId,
          ...(card ? { card } : {}),
          ...extra,
        })
      }
    >
      {children}
    </Link>
  );
}
