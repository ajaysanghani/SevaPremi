'use client';

import { useState } from 'react';
import { MessageCircle, Share2, Check } from 'lucide-react';

// India-first share: WhatsApp wa.me → navigator.share → clipboard copy.
// Analytics: caller passes onShare(channel) and tracks via packages/analytics.

export type ShareBarProps = {
  url: string;
  title: string;
  onShare?: (channel: 'whatsapp' | 'native' | 'copy') => void;
  className?: string;
};

export function ShareBar({ url, title, onShare, className = '' }: ShareBarProps) {
  const [copied, setCopied] = useState(false);

  function handleWhatsApp() {
    const text = encodeURIComponent(`${title}\n${url}`);
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
    onShare?.('whatsapp');
  }

  async function handleNativeOrCopy() {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, url });
        onShare?.('native');
        return;
      } catch {
        // user dismissed — fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      onShare?.('copy');
    } catch {
      // clipboard unavailable
    }
  }

  const btn =
    'inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-medium transition hover:bg-surface-sunken focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring';

  return (
    <div className={`flex items-center gap-2 ${className}`} role="group" aria-label="Share options">
      <button type="button" onClick={handleWhatsApp} className={btn} aria-label="Share on WhatsApp">
        <MessageCircle size={15} aria-hidden="true" />
        <span className="hidden sm:inline">WhatsApp</span>
      </button>
      <button
        type="button"
        onClick={handleNativeOrCopy}
        className={btn}
        aria-label={copied ? 'Link copied' : 'Copy link or share'}
      >
        {copied ? (
          <>
            <Check size={15} aria-hidden="true" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Share2 size={15} aria-hidden="true" />
            <span className="hidden sm:inline">Share</span>
          </>
        )}
      </button>
    </div>
  );
}
