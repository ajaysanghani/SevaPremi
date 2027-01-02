'use client';

import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { WHATSAPP_CONTACT_LOCAL_DISPLAY, waContactUrl } from '@/lib/constants';
import { pageLanguageFor, type PageLanguage } from '@/lib/page-language';

/**
 * Per-page-language copy for the footer's "join the movement" strip. English
 * everywhere except pages registered in another language in lib/page-language.ts.
 */
export const JOIN_MOVEMENT_COPY: Record<PageLanguage, { lead: string; message: string }> = {
  en: {
    lead: 'Join the movement',
    message: 'I want to join the SevaPremi movement.',
  },
  hi: {
    lead: 'आंदोलन से जुड़ें',
    message: 'मैं सेवाप्रेमी आंदोलन से जुड़ना चाहता हूँ।',
  },
  mr: {
    lead: 'चळवळीत सामील व्हा',
    message: 'मला सेवाप्रेमी चळवळीत सामील व्हायचं आहे.',
  },
  gu: {
    lead: 'આંદોલનમાં જોડાઓ',
    message: 'મારે સેવાપ્રેમી આંદોલનમાં જોડાવું છે.',
  },
};

/** Presentational strip — pure, so it can be snapshot-tested per language. */
export function FooterJoinStripView({ lang }: { lang: PageLanguage }) {
  const copy = JOIN_MOVEMENT_COPY[lang];
  return (
    <a
      lang={lang}
      href={waContactUrl(copy.message)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-[44px] items-center gap-2 font-semibold"
    >
      <MessageCircle className="text-whatsapp h-5 w-5 shrink-0" aria-hidden="true" />
      <span>
        {copy.lead} — WhatsApp{' '}
        <span className="whitespace-nowrap tabular-nums">{WHATSAPP_CONTACT_LOCAL_DISPLAY}</span>
      </span>
    </a>
  );
}

/** Site-wide footer strip; picks its language from the current page. */
export function FooterJoinStrip() {
  const pathname = usePathname();
  return <FooterJoinStripView lang={pageLanguageFor(pathname)} />;
}
