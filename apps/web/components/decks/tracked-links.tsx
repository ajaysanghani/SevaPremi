'use client';

import type { ReactNode } from 'react';
import { CopyButton } from '@/components/CopyButton';
import type { PageLanguage } from '@/lib/page-language';
import { useCtaTracker, type CtaEvent, type PairedPageKind } from './deck-analytics';

type TrackContext = { kind: PairedPageKind; locale: string; slug: string; lang: PageLanguage };

/**
 * An external link (WhatsApp) that records a deck share or pledge CTA click.
 * The href is built server-side; this island only adds the click event.
 */
export function TrackedExternalLink({
  track: ctx,
  event,
  href,
  className,
  children,
}: {
  track: TrackContext;
  event: CtaEvent;
  href: string;
  className: string;
  children: ReactNode;
}) {
  const onTrack = useCtaTracker(ctx);
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => onTrack(event)}
      className={className}
    >
      {children}
    </a>
  );
}

export function TrackedCopyButton({
  track: ctx,
  text,
  label,
  copiedLabel,
}: {
  track: TrackContext;
  text: string;
  label: string;
  copiedLabel: string;
}) {
  const onTrack = useCtaTracker(ctx);
  return (
    <CopyButton
      text={text}
      label={label}
      copiedLabel={copiedLabel}
      onCopied={() => onTrack({ kind: ctx.kind, value: 'copy' })}
    />
  );
}
