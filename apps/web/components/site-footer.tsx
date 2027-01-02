import { useTranslations } from 'next-intl';
import { SharedFooter, type SiteConfig } from '@sasarjan/web-core';
import { Link } from '@/i18n/routing';
import { FooterJoinStrip } from './footer-join-strip';

export function SiteFooter({ site, condensed }: { site: SiteConfig; condensed?: boolean }) {
  const t = useTranslations('footer');

  return (
    <SharedFooter
      variant="lean"
      site={site}
      linkComponent={Link}
      condensed={condensed}
      // The space below is for the fixed bottom bar on phones.
      className="mt-16 pb-14 md:pb-0"
      notice={
        <div className="flex flex-wrap items-center gap-x-4">
          <span>{t('openSource')}</span>
          <FooterJoinStrip />
        </div>
      }
    />
  );
}
