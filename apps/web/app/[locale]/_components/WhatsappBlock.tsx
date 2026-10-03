'use client';

import { useTranslations } from 'next-intl';
import { ExternalLink, MessageCircle } from 'lucide-react';
import { buttonVariants } from '@sevapremi/ui';
import { useTrack } from '@sevapremi/analytics';
import { Link } from '@/i18n/routing';
import { WHATSAPP_COMMUNITY_URL } from '@/lib/constants';

// Join strip — sits late on the homepage on plain surface (the two khadi
// bands are spent on hero + proof, §5.1). Quiet outline CTA + a text link
// to the Saathi path; never competes with the hero's solid primary.
export function WhatsappBlock({ locale }: { locale: string }) {
  const t = useTranslations('home.whatsApp');
  const tJoin = useTranslations('homeV3.joinStrip');
  const track = useTrack();

  function handleClick() {
    track({
      event: 'home_whatsapp_join_clicked',
      locale,
      entity_type: 'home',
      entity_id: 'whatsapp_community',
      stage: 'discovery',
      viewer_personas: [],
    });
  }

  return (
    <section className="border-border bg-surface border-t">
      <div className="mx-auto flex max-w-5xl flex-col items-start gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 sm:py-12 lg:px-8">
        <div className="flex items-start gap-3">
          <div className="bg-brand-50 text-brand-700 ring-brand-100 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ring-1">
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-heading text-ink mb-1 font-bold tracking-tight">
              {t('title')}
            </h2>
            <p className="text-ink-muted max-w-xl text-sm">{t('body')}</p>
          </div>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <a
            href={WHATSAPP_COMMUNITY_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleClick}
            className={buttonVariants({ variant: 'outline', tone: 'primary' })}
          >
            {t('cta')}
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
          <Link
            href={'/be-a-sevapremi-saathi' as never}
            className={buttonVariants({ variant: 'link', tone: 'primary' })}
          >
            {tJoin('saathiCta')}
          </Link>
        </div>
      </div>
    </section>
  );
}
