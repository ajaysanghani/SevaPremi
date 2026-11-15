import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ArrowUpRight } from 'lucide-react';
import { hasTranslations } from '@sevapremi/i18n';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { Card, cn } from '@sevapremi/ui';
import { Link, type Locale } from '@/i18n/routing';
import { STAKEHOLDERS } from './content';
import { Icon } from './_components/icon';
import { ACCENT_SOFT } from './_components/accent';
import { jsonLdHtml } from '@/components/json-ld';

export const personas = PERSONA_KEYS;

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.sevapremi.com';

function urlFor(locale: string): string {
  return locale === 'en' ? `${BASE_URL}/stakeholders` : `${BASE_URL}/${locale}/stakeholders`;
}

const TITLE = 'Who are you on SevaPremi? Find your role';
const DESCRIPTION =
  'NGOs, donors, companies, volunteers, experts, government, students and more — see exactly how you participate and benefit on SevaPremi, and start in one message.';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const translated = hasTranslations(locale as Locale);
  const url = urlFor(locale);
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: {
      canonical: url,
      languages: { en: urlFor('en'), 'x-default': urlFor('en') },
    },
    openGraph: {
      title: TITLE,
      description: DESCRIPTION,
      url,
      type: 'website',
      siteName: 'SevaPremi',
      locale,
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: TITLE }],
    },
    twitter: {
      card: 'summary_large_image',
      title: TITLE,
      description: DESCRIPTION,
      images: ['/opengraph-image'],
    },
    robots: translated ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function StakeholderIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const url = urlFor(locale);

  const ldjson = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        url,
        name: 'Find your role on SevaPremi',
        description: DESCRIPTION,
        inLanguage: locale,
        isPartOf: { '@id': `${BASE_URL}#website` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: 'Stakeholders', item: url },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(ldjson) }}
      />
      <main className="bg-surface">
        <section className="border-border bg-surface-sunken border-b">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <p className="text-saffron-700 text-meta font-semibold uppercase tracking-wider">
              For everyone
            </p>
            <h1 className="font-display text-display sm:text-display-lg text-ink mt-2 max-w-3xl font-bold tracking-tight">
              Whoever you are, <span className="text-saffron-700">there&rsquo;s a way in</span>.
            </h1>
            <p className="text-ink-muted text-subhead mt-4 max-w-2xl leading-relaxed">
              A parent is a resident, a school donor and an RWA member all at once. Pick where to
              start &mdash; each role shows exactly how you take part and what you get.
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STAKEHOLDERS.map((s) => (
              <li key={s.slug}>
                <Link href={`/stakeholders/${s.slug}`} className="group block h-full">
                  <Card className="group-focus-visible:outline-ring h-full flex-col gap-3 p-5 group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-2">
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          'flex h-11 w-11 items-center justify-center rounded-xl',
                          ACCENT_SOFT[s.accent],
                        )}
                      >
                        <Icon name={s.icon} className="h-5 w-5" />
                      </span>
                      <ArrowUpRight
                        className="text-ink-muted h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </div>
                    <h2 className="font-display text-ink text-lg font-semibold tracking-tight">
                      {s.eyebrow.replace(/^For /, '')}
                    </h2>
                    <p className="text-ink-muted line-clamp-2 text-sm leading-relaxed">{s.lede}</p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>

          <p className="text-ink-muted mt-10 text-sm">
            Prefer a walkthrough?{' '}
            <Link href="/intro" className="text-brand-700 font-medium hover:underline">
              Take the guided tour &rarr;
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
