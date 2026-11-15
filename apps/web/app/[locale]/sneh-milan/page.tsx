import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { MessageCircle } from 'lucide-react';
import { Card, SectionHeader, buttonVariants } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { WHATSAPP_COMMUNITY_URL, waContactUrl } from '@/lib/constants';
import { SITE_URL, canonicalUrl } from '@/lib/seo/canonical';
import { pageMetadata } from '@/lib/seo/page';
import { SNEH_MILAN_FORMATS } from '@/lib/sneh-milan';
import { FormatIcon } from './_components/format-icon';
import { jsonLdHtml } from '@/components/json-ld';

// Events serve people who go (citizen), rally neighbours (connector), join causes
// (activist), or are the people the meetup is for (beneficiary).
export const personas = ['citizen', 'connector', 'activist', 'beneficiary'] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata({
    locale,
    path: '/sneh-milan',
    title: 'Sneh Milan — civic meetups across India | SevaPremi',
    description:
      'Potlucks, reading circles, open mics, board games and more — open neighbourhood gatherings you can join or start in your locality.',
    ogTitle: 'Sneh Milan on SevaPremi',
    ogDescription: 'Open neighbourhood gatherings, free to attend.',
  });
}

export default async function SnehMilanPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Sneh Milan circle formats',
    itemListElement: SNEH_MILAN_FORMATS.map((f, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: f.name,
      url: canonicalUrl(locale, `/sneh-milan/formats/${f.slug}`),
    })),
    isPartOf: { '@type': 'WebSite', name: 'SevaPremi', url: SITE_URL },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
      />
      <div className="mx-auto max-w-7xl px-6 py-10">
        <header className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--brand-600))]">
            Sneh Milan
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            Neighbourhood gatherings, open to all
          </h1>
          <p className="mt-4 max-w-prose text-sm text-[rgb(var(--muted-foreground))]">
            A Sneh Milan is a SevaPremi meetup — a potluck, an open mic, a study circle. Independent
            of any Mission Circle, open to anyone.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a
              href={WHATSAPP_COMMUNITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: 'solid', tone: 'primary' })}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Join the WhatsApp community
            </a>
            <a
              href={waContactUrl('Hi SevaPremi, I would like to host a Sneh Milan in my locality.')}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: 'outline', tone: 'primary' })}
            >
              Host one in your locality
            </a>
          </div>
        </header>

        <section className="mt-14" aria-labelledby="milan-formats-heading">
          <SectionHeader
            headingId="milan-formats-heading"
            title="Circles by format"
            subtitle="Pick a format to see what it is and how to start one near you."
          />
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SNEH_MILAN_FORMATS.map((f) => (
              <li key={f.slug}>
                <Card className="flex-col p-5">
                  <Link
                    href={`/sneh-milan/formats/${f.slug}` as never}
                    className="flex h-full flex-col gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <span className="bg-brand-50 text-brand-700 flex size-11 items-center justify-center rounded-full">
                      <FormatIcon name={f.icon} className="size-5" />
                    </span>
                    <span className="font-display text-ink text-lg font-semibold">{f.name}</span>
                    <span className="text-ink-muted text-sm">{f.tagline}</span>
                  </Link>
                </Card>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-10 max-w-prose rounded-lg bg-[rgb(var(--muted))] p-4 text-sm text-[rgb(var(--muted-foreground))]">
          Hosting a Sneh Milan? Message us and we will help you get the first one going.
        </p>
      </div>
    </>
  );
}
