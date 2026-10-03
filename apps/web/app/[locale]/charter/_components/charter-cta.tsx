'use client';

import { useTranslations } from 'next-intl';
import { ExternalLink } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useTrack } from '@sevapremi/analytics';
import { WHATSAPP_COMMUNITY_URL } from '@/lib/constants';

export function CharterCta({ locale }: { locale: string }) {
  const t = useTranslations('charter.cta');
  const track = useTrack();

  return (
    <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
      <Link
        href="/coming-soon/join"
        onClick={() =>
          track({
            event: 'charter_join_clicked',
            locale,
            entity_type: 'page',
            entity_id: 'charter',
            stage: 'entry',
            viewer_personas: [],
          })
        }
        className="bg-sevapremi-indigoDeep hover:bg-sevapremi-indigoDeep/90 focus-visible:outline-sevapremi-saffronRule inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-7 py-3 text-base font-semibold text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <span>{t('join')}</span>
        <span aria-hidden>→</span>
      </Link>
      <a
        href={WHATSAPP_COMMUNITY_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() =>
          track({
            event: 'charter_whatsapp_clicked',
            locale,
            entity_type: 'page',
            entity_id: 'charter',
            stage: 'discovery',
            viewer_personas: [],
          })
        }
        className="border-sevapremi-indigoDeep/25 text-sevapremi-indigoDeep hover:bg-sevapremi-indigoDeep/5 focus-visible:outline-sevapremi-saffronRule inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border bg-white px-7 py-3 text-base font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {t('whatsapp')}
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
      </a>
    </div>
  );
}
