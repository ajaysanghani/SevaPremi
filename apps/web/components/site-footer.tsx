import type { ReactNode } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { ExternalLink, Mail } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { FOOTER_GROUPS, type FooterColumn, type FooterLink } from '@/lib/nav/registry';
import { FooterJoinStrip } from './footer-join-strip';

function FooterLinkRow({ item }: { item: FooterLink }) {
  const className =
    'text-sm text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sevapremi-saffronRule';

  if (item.kind === 'external') {
    return (
      <li>
        <a
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          className={`${className} inline-flex items-center gap-1`}
        >
          {item.label}
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </li>
    );
  }

  if (item.kind === 'mailto') {
    return (
      <li>
        <a
          href={`mailto:${item.address}`}
          className={`${className} inline-flex items-center gap-1`}
        >
          <Mail className="h-3 w-3" aria-hidden="true" />
          {item.address}
        </a>
      </li>
    );
  }

  return (
    <li>
      <Link href={item.href} className={className}>
        {item.label}
      </Link>
    </li>
  );
}

function FooterColumnView({ column }: { column: FooterColumn }) {
  return (
    <div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[rgb(var(--foreground))]">
        {column.title}
      </p>
      <ul className="space-y-2">
        {column.links.map((item) => (
          <FooterLinkRow key={item.kind === 'mailto' ? item.address : item.href} item={item} />
        ))}
      </ul>
    </div>
  );
}

export function SiteFooter({ ecosystemBand }: { ecosystemBand?: ReactNode }) {
  const t = useTranslations();
  const year = new Date().getFullYear();

  return (
    <footer
      className="border-saffron-300 mt-16 border-t-2 bg-[rgb(var(--background))]"
      role="contentinfo"
    >
      <FooterJoinStrip />
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-10 flex flex-col items-start gap-3 border-b border-[rgb(var(--border))] pb-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Image
              src="/brand/sevapremi.svg"
              alt="SevaPremi"
              width={381}
              height={100}
              className="h-[60px] w-auto"
            />
            <span lang="hi" className="text-lg font-semibold text-[rgb(var(--foreground))]">
              सेवाप्रेमी
            </span>
          </div>
          <p className="font-display text-lg font-bold text-[rgb(var(--foreground))] sm:text-xl">
            {t('footer.title')}
          </p>
          <p className="max-w-xl text-sm leading-relaxed text-[rgb(var(--muted-foreground))]">
            {t('footer.description')}
          </p>
        </div>
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {FOOTER_GROUPS.map((column) => (
            <FooterColumnView key={column.id} column={column} />
          ))}
        </div>
      </div>

      {ecosystemBand ? (
        <div className="border-t border-[rgb(var(--border))]">{ecosystemBand}</div>
      ) : null}

      <div className="border-t border-[rgb(var(--border))]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[rgb(var(--muted-foreground))]">© {year} SevaPremi</p>
          <p className="text-xs text-[rgb(var(--muted-foreground))]">{t('footer.openSource')}</p>
        </div>
      </div>
    </footer>
  );
}
