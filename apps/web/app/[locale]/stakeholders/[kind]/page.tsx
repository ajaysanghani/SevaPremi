import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ArrowUpRight, MessageCircle, ShieldCheck } from 'lucide-react';
import { hasTranslations } from '@sevapremi/i18n';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { StickyActionBar, buttonVariants, cn } from '@sevapremi/ui';
import { Link, type Locale } from '@/i18n/routing';
import { waContactUrl } from '@/lib/constants';
import { STAKEHOLDER_SLUGS, getStakeholder } from '../content';
import type { StakeholderPage } from '../content/_schema';
import { StakeholderHero } from '../_components/stakeholder-hero';
import { ParticipateSteps } from '../_components/participate-steps';
import { BenefitGrid } from '../_components/benefit-grid';
import { FlowStrip } from '../_components/flow-strip';
import { StakeholderCta } from '../_components/stakeholder-cta';
import { ACCENT_RING, ACCENT_SOFT } from '../_components/accent';
import { jsonLdHtml } from '@/components/json-ld';

// Fully static: every stakeholder type is generated at build, unknown ones 404.
// This page lives at /stakeholders/<type>; individual org profiles for that type
// nest beneath it at /stakeholders/<type>/<org> (the sibling [slug] route).
export const dynamicParams = false;

// Persona-aware UX (CLAUDE.md rule 11): one route serves every stakeholder, so it
// declares the full persona set; per-page mapping lives in each content file.
export const personas = PERSONA_KEYS;

export function generateStaticParams() {
  return STAKEHOLDER_SLUGS.map((slug) => ({ kind: slug }));
}

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.sevapremi.com';

function urlFor(locale: string, kind: string): string {
  const path = `/stakeholders/${kind}`;
  return locale === 'en' ? `${BASE_URL}${path}` : `${BASE_URL}/${locale}${path}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; kind: string }>;
}): Promise<Metadata> {
  const { locale, kind } = await params;
  const data = getStakeholder(kind);
  if (!data) return {};
  const translated = hasTranslations(locale as Locale);
  const url = urlFor(locale, kind);
  return {
    title: data.seo.title,
    description: data.seo.description,
    alternates: {
      canonical: url,
      languages: { en: urlFor('en', kind), 'x-default': urlFor('en', kind) },
    },
    openGraph: {
      title: data.seo.title,
      description: data.seo.description,
      url,
      type: 'website',
      siteName: 'SevaPremi',
      locale,
      images: [
        { url: `/api/og/stakeholder/${kind}`, width: 1200, height: 630, alt: data.seo.title },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: data.seo.title,
      description: data.seo.description,
      images: [`/api/og/stakeholder/${kind}`],
    },
    robots: translated ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function StakeholderPage({
  params,
}: {
  params: Promise<{ locale: string; kind: string }>;
}) {
  const { locale, kind } = await params;
  setRequestLocale(locale);
  const data = getStakeholder(kind);
  if (!data) notFound();

  const url = urlFor(locale, kind);
  const ldjson = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: data.seo.title,
        description: data.seo.description,
        inLanguage: locale,
        isPartOf: { '@id': `${BASE_URL}#website` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Stakeholders',
            item: `${BASE_URL}/stakeholders`,
          },
          { '@type': 'ListItem', position: 3, name: data.eyebrow, item: url },
        ],
      },
      {
        '@type': 'Organization',
        '@id': `${BASE_URL}#organization`,
        name: 'SevaPremi',
        url: BASE_URL,
      },
    ],
  };

  const related = data.related
    .map((s) => getStakeholder(s))
    .filter((r): r is StakeholderPage => Boolean(r));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(ldjson) }}
      />
      <main className="bg-surface">
        <StakeholderHero data={data} />

        <div className="mx-auto max-w-5xl space-y-14 px-4 pb-32 pt-12 sm:space-y-20 sm:px-6 sm:pb-20 sm:pt-16 lg:px-8">
          {/* Why you'll care */}
          <section aria-labelledby="problem-heading">
            <h2
              id="problem-heading"
              className="font-display text-title sm:text-title-lg text-ink max-w-3xl font-bold tracking-tight"
            >
              {data.problem.title}
            </h2>
            <p className="text-ink-muted mt-4 max-w-3xl text-lg leading-relaxed">
              {data.problem.body}
            </p>
          </section>

          <ParticipateSteps data={data} />
          <BenefitGrid data={data} />
          <FlowStrip active={data.flowNode} accent={data.accent} />

          {/* Trust note */}
          {data.proof ? (
            <section
              className={cn(
                'rounded-3xl p-6 ring-1 sm:p-8',
                ACCENT_SOFT[data.accent],
                ACCENT_RING[data.accent],
              )}
            >
              <div className="flex items-start gap-4">
                <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-lg font-bold tracking-tight">
                    {data.proof.title}
                  </h2>
                  <p className="mt-1 leading-relaxed">{data.proof.body}</p>
                </div>
              </div>
            </section>
          ) : null}

          {/* Related units */}
          <section aria-labelledby="units-heading">
            <h2
              id="units-heading"
              className="font-display text-heading text-ink font-bold tracking-tight"
            >
              The parts of SevaPremi you&rsquo;ll use
            </h2>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {data.units.map((u) => (
                <Link
                  key={u.href}
                  href={u.href}
                  className="text-ink ring-border bg-surface-raised hover:bg-surface-sunken inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium ring-1 transition"
                >
                  {u.label}
                  <ArrowUpRight className="text-ink-muted h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>

          <StakeholderCta data={data} />

          {/* Cross-links to sibling roles + the guided tour */}
          <section className="border-border border-t pt-8">
            <p className="text-ink-muted text-sm">Wear more than one hat? Explore another role:</p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/stakeholders/${r.slug}`}
                  className="text-brand-800 ring-brand-600/20 bg-brand-50 hover:bg-brand-100 inline-flex items-center rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition"
                >
                  {r.eyebrow.replace(/^For /, '')}
                </Link>
              ))}
              <Link
                href="/stakeholders"
                className="text-ink-muted ring-border hover:bg-surface-sunken inline-flex items-center rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition"
              >
                All roles &rarr;
              </Link>
            </div>
            <p className="text-ink-muted mt-6 text-sm">
              New to SevaPremi?{' '}
              <Link href="/intro" className="text-brand-700 font-medium hover:underline">
                Take the guided tour &rarr;
              </Link>
            </p>
          </section>
        </div>
      </main>

      {/* Mobile sticky WhatsApp CTA. The StickyActionBar shell already sits above
          the global MobileBottomBar, so no per-page offset is needed. */}
      <StickyActionBar>
        <a
          href={waContactUrl(data.whatsappMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            buttonVariants({ variant: 'solid', tone: 'success', size: 'md' }),
            'flex-1',
          )}
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Message us on WhatsApp
        </a>
      </StickyActionBar>
    </>
  );
}
