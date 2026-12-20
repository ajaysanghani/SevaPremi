'use client';

import type { ReactNode } from 'react';
import { useMissionTrack } from './analytics';

/** A tracked link to a section of this page. */
export function MissionCta({
  href,
  locale,
  ctaId,
  position,
  className,
  children,
}: {
  href: `#${string}`;
  locale: string;
  ctaId: string;
  position: string;
  className?: string;
  children: ReactNode;
}) {
  const track = useMissionTrack(locale);
  return (
    <a
      href={href}
      className={className}
      onClick={() => track('mission_cta_clicked', { cta_id: ctaId, cta_position: position })}
    >
      {children}
    </a>
  );
}
