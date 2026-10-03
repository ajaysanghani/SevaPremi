'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { MessageCircle, Share2 } from 'lucide-react';
import { buttonVariants, cn } from '@sevapremi/ui';
import { CopyButton } from '@/components/CopyButton';
import { kidsZeroMobilePhone as c } from '../content';
import { shareLink, shareText } from '../compose-message';
import { useShareClicked } from './analytics';

const QR_SRC = '/campaigns/kids-zero-mobile-phone/qr.png';

/**
 * Four ways to pass the page on: WhatsApp with parent-shaped copy, the device's
 * own share sheet where it exists, a plain copied link, and a QR for a room
 * full of people. Each channel carries its own `?ref=` so we can tell which
 * one people actually use.
 */
export function ShareRow({ locale }: { locale: string }) {
  const shareClicked = useShareClicked(locale);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  async function onNativeShare() {
    shareClicked('native');
    try {
      await navigator.share({
        title: c.seo.title,
        text: c.share.message,
        url: shareLink('whatsapp'),
      });
    } catch {
      // Sheet dismissed, or sharing refused — nothing to recover from.
    }
  }

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-start">
      <div>
        <p className="text-ink-muted text-base leading-relaxed">{c.share.lead}</p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText('whatsapp'))}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => shareClicked('whatsapp')}
            className={cn(buttonVariants({ variant: 'solid', tone: 'indigo', size: 'lg' }))}
          >
            <MessageCircle className="text-whatsapp h-5 w-5" aria-hidden="true" />
            {c.share.whatsappLabel}
          </a>
          {canNativeShare ? (
            <button
              type="button"
              onClick={onNativeShare}
              className={cn(buttonVariants({ variant: 'outline', tone: 'indigo', size: 'lg' }))}
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              {c.share.nativeLabel}
            </button>
          ) : null}
          <CopyButton
            text={shareLink('copy')}
            label={c.share.copyLabel}
            copiedLabel={c.share.copiedLabel}
            onCopied={() => shareClicked('copy')}
          />
        </div>
      </div>

      <figure className="bg-surface-raised ring-border flex flex-col items-center rounded-2xl p-5 text-center ring-1">
        <figcaption className="font-display text-heading text-ink font-bold">
          {c.share.qrTitle}
        </figcaption>
        <p className="text-ink-muted mt-1 max-w-xs text-sm">{c.share.qrLead}</p>
        <Image
          src={QR_SRC}
          alt={c.share.qrAlt}
          width={240}
          height={240}
          unoptimized
          className="mt-4 aspect-square h-auto w-56 max-w-full"
        />
      </figure>
    </div>
  );
}
