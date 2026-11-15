import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { MessageCircle } from 'lucide-react';
import { buttonVariants } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { WHATSAPP_COMMUNITY_URL, waContactUrl } from '@/lib/constants';
import { SITE_URL, canonicalUrl } from '@/lib/seo/canonical';
import { pageMetadata } from '@/lib/seo/page';
import { SNEH_MILAN_FORMATS, snehMilanFormatBySlug } from '@/lib/sneh-milan';
import { FormatIcon } from '../../_components/format-icon';
import { jsonLdHtml } from '@/components/json-ld';

export const personas = ['citizen', 'connector', 'activist', 'beneficiary'] as const;

export const dynamicParams = false;

export function generateStaticParams() {
  return SNEH_MILAN_FORMATS.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const format = snehMilanFormatBySlug(slug);
  if (!format) return {};
  return pageMetadata({
    locale,
    path: `/sneh-milan/formats/${slug}`,
    title: `${format.name} · Sneh Milan · SevaPremi`,
    description: `${format.tagline}. ${format.description}`,
    ogTitle: `${format.name} · Sneh Milan`,
  });
}

export default async function SnehMilanFormatPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const format = snehMilanFormatBySlug(slug);
  if (!format) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `${format.name} · Sneh Milan`,
    description: format.description,
    url: canonicalUrl(locale, `/sneh-milan/formats/${slug}`),
    isPartOf: { '@type': 'WebSite', name: 'SevaPremi', url: SITE_URL },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
      />
      <div className="mx-auto max-w-3xl px-6 py-10">
        <Link
          href="/sneh-milan"
          className="inline-flex min-h-[44px] items-center text-sm font-medium underline underline-offset-4"
        >
          ← All Sneh Milan circles
        </Link>
        <header className="mt-4">
          <span className="bg-brand-50 text-brand-700 flex size-12 items-center justify-center rounded-full">
            <FormatIcon name={format.icon} className="size-6" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">{format.name}</h1>
          <p className="mt-2 text-base text-[rgb(var(--muted-foreground))]">{format.tagline}</p>
        </header>
        <p className="mt-6 max-w-prose text-base leading-relaxed">{format.description}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <a
            href={waContactUrl(
              `Hi SevaPremi, I would like to start or join a ${format.name} near me.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: 'solid', tone: 'primary' })}
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Start or join one near you
          </a>
          <a
            href={WHATSAPP_COMMUNITY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: 'outline', tone: 'primary' })}
          >
            Join the WhatsApp community
          </a>
        </div>
      </div>
    </>
  );
}
