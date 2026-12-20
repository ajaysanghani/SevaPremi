import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { buttonVariants, cn } from '@sevapremi/ui';
import { Crowd } from '@/components/crowd';
import { JsonLd } from '@/components/json-ld';
import { Link } from '@/i18n/routing';
import { isCheckoutOpen, isFormOpen } from '@/lib/mission/config';
import { KIT_CURRENCY, KIT_NAME, KIT_PRICE_INR } from '@/lib/mission/kit';
import { SITE_URL, canonicalUrl } from '@/lib/seo/canonical';
import { pageMetadata } from '@/lib/seo/page';
import { FoundationPath } from './_components/FoundationPath';
import { LandingViewedTracker } from './_components/LandingViewedTracker';
import { MissionCta } from './_components/MissionCta';
import { MissionForm } from './_components/MissionForm';
import {
  PATH,
  audience,
  challenges,
  faqs,
  form,
  foundations,
  hero,
  kit,
  seo,
  stages,
} from './content';

export const personas = PERSONA_KEYS;

const SHELL = 'mx-auto max-w-6xl px-4 sm:px-6 lg:px-8';
const H2 = 'font-display text-title-lg sm:text-display text-ink text-balance font-bold';
const LEAD = 'text-ink-muted mt-4 max-w-2xl text-lg leading-relaxed';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const base = pageMetadata({ locale, path: PATH, ...seo });
  const image = { url: `${PATH}/opengraph-image`, width: 1200, height: 630, alt: hero.subtitle };
  return {
    ...base,
    openGraph: { ...base.openGraph, images: [image] },
    twitter: { ...base.twitter, images: [image.url] },
  };
}

export default async function MissionToMovementPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const checkoutOpen = isCheckoutOpen();
  const url = canonicalUrl(locale, PATH);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': url,
        url,
        name: seo.title,
        description: seo.description,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map(({ q, a }) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
      // Advertised to search engines only once it can actually be bought.
      ...(checkoutOpen
        ? [
            {
              '@type': 'Product',
              name: KIT_NAME,
              description: kit.lead,
              image: `${url}/opengraph-image`,
              brand: { '@type': 'Brand', name: 'SevaPremi' },
              offers: {
                '@type': 'Offer',
                url: `${url}#starter-kit`,
                price: KIT_PRICE_INR,
                priceCurrency: KIT_CURRENCY,
                availability: 'https://schema.org/InStock',
              },
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <LandingViewedTracker locale={locale} />

      <section aria-labelledby="mission-heading" className="bg-sevapremi-indigoDeep text-white">
        <div className={cn(SHELL, 'pt-12 sm:pt-20')}>
          <h1
            id="mission-heading"
            className="font-display text-balance text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl"
          >
            {hero.title}
          </h1>
          <p className="font-display text-saffron-200 mt-5 max-w-3xl text-balance text-2xl leading-snug sm:text-3xl">
            {hero.subtitle}
          </p>
          <div className="mt-6 max-w-2xl space-y-4 text-lg leading-relaxed text-white/85">
            {hero.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <MissionCta
              href="#your-mission"
              locale={locale}
              ctaId="start"
              position="hero"
              className={buttonVariants({
                size: 'lg',
                className:
                  'bg-saffron-300 text-sevapremi-indigoDeep hover:bg-saffron-200 focus-visible:outline-white',
              })}
            >
              {hero.primaryCta}
            </MissionCta>
            <MissionCta
              href="#framework"
              locale={locale}
              ctaId="framework"
              position="hero"
              className={buttonVariants({
                variant: 'ghost',
                size: 'lg',
                className:
                  'text-white ring-1 ring-white/50 hover:bg-white/10 focus-visible:outline-white',
              })}
            >
              {hero.secondaryCta}
            </MissionCta>
          </div>
        </div>
        <Crowd counts={[1, 1, 1, 2, 3, 4, 5]} className="mx-auto mt-10 w-full max-w-md sm:hidden" />
        <Crowd
          counts={[1, 1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7]}
          className="mx-auto mt-4 hidden w-full max-w-6xl px-8 sm:block"
        />
      </section>

      <section aria-labelledby="who-heading" className="py-16 sm:py-24">
        <div className={cn(SHELL, 'grid gap-10 lg:grid-cols-[2fr_3fr] lg:gap-16')}>
          <div>
            <h2 id="who-heading" className={H2}>
              {audience.title}
            </h2>
            <p className="text-ink mt-4 text-lg leading-relaxed">{audience.lead}</p>
          </div>
          <ul className="divide-border border-border divide-y border-y">
            {audience.people.map(([who, why]) => (
              <li key={who} className="py-3.5 text-lg leading-snug">
                <strong className="text-ink font-semibold">{who}</strong>{' '}
                <span className="text-ink-muted">{why}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="framework"
        aria-labelledby="framework-heading"
        className="bg-surface-sunken scroll-mt-[var(--header-h)] py-16 sm:py-24"
      >
        <div className={SHELL}>
          <h2 id="framework-heading" className={H2}>
            {foundations.title}
          </h2>
          <p className={cn(LEAD, 'mb-10')}>{foundations.lead}</p>
          <FoundationPath items={foundations.items} locale={locale} />
          <p className="text-ink-muted mt-8 text-sm">{foundations.exampleNote}</p>
        </div>
      </section>

      <section aria-labelledby="stages-heading" className="py-16 sm:py-24">
        <div className={SHELL}>
          <h2 id="stages-heading" className={H2}>
            {stages.title}
          </h2>
          <p className={LEAD}>{stages.lead}</p>
          <ol className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
            {stages.items.map((stage) => (
              <li key={stage.name} className="flex flex-col">
                <div className="border-sevapremi-saffronRule flex h-48 items-end border-b-4">
                  <Crowd
                    counts={stage.counts}
                    width={330}
                    height={190}
                    className="w-full"
                    figureClassName="stroke-white"
                  />
                </div>
                <div className="lg:pr-6">
                  <h3 className="font-display text-title text-ink mt-5 font-bold">{stage.name}</h3>
                  <p className="text-ink mt-2 text-base leading-relaxed">{stage.body}</p>
                  <p className="text-ink-muted mt-3 text-base leading-relaxed">
                    For example: {stage.example}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="why-heading" className="bg-surface-sunken py-16 sm:py-24">
        <div className={SHELL}>
          <h2 id="why-heading" className={H2}>
            {challenges.title}
          </h2>
          <p className={LEAD}>{challenges.lead}</p>
          <ul className="divide-ink/15 border-ink/15 mt-10 divide-y border-y">
            {challenges.items.map(([problem, foundation, help]) => (
              <li key={problem} className="grid gap-2 py-5 md:grid-cols-2 md:gap-10">
                <p className="font-display text-ink text-xl leading-snug">{problem}</p>
                <p className="text-ink-muted text-base leading-relaxed">
                  <strong className="text-brand-700 font-semibold">{foundation}.</strong> {help}
                </p>
              </li>
            ))}
          </ul>
          <p className="text-ink mt-8 max-w-2xl text-lg leading-relaxed">{challenges.close}</p>
        </div>
      </section>

      <section
        id="starter-kit"
        aria-labelledby="kit-heading"
        className="bg-brand-900 scroll-mt-[var(--header-h)] py-16 text-white sm:py-24"
      >
        <div className={cn(SHELL, 'grid items-start gap-12 lg:grid-cols-2 lg:gap-16')}>
          <div>
            <h2
              id="kit-heading"
              className="font-display text-title-lg sm:text-display text-balance font-bold"
            >
              {kit.title}
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-white/90">{kit.lead}</p>
            <p className="font-display text-saffron-200 mt-8 text-6xl font-bold">
              ₹{KIT_PRICE_INR}
            </p>
            <ul className="mt-4 space-y-2 text-base text-white/90">
              {kit.facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
            <MissionCta
              href="#your-mission"
              locale={locale}
              ctaId="kit"
              position="kit"
              className={buttonVariants({
                size: 'lg',
                className:
                  'bg-saffron-300 text-sevapremi-indigoDeep hover:bg-saffron-200 mt-8 focus-visible:outline-white',
              })}
            >
              {kit.cta}
            </MissionCta>
            <p className="mt-4 text-base text-white/80">
              {checkoutOpen ? kit.how : kit.closedNote}
            </p>
          </div>
          <div className="bg-sevapremi-khadi text-ink rounded-l-sm rounded-r-2xl p-6 shadow-2xl sm:p-10 lg:-rotate-1">
            <h3 className="font-display text-title font-bold">Inside the workbook</h3>
            <ol className="marker:text-terracotta-700 marker:font-display mt-5 list-decimal space-y-2.5 pl-7 text-base leading-snug marker:font-bold">
              {kit.parts.map((part) => (
                <li key={part} className="pl-2">
                  {part}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section
        id="your-mission"
        aria-labelledby="form-heading"
        className="scroll-mt-[var(--header-h)] py-16 sm:py-24"
      >
        <div className={cn(SHELL, 'grid gap-10 lg:grid-cols-[2fr_3fr] lg:gap-16')}>
          <div>
            <h2 id="form-heading" className={H2}>
              {form.title}
            </h2>
            <div className="text-ink-muted mt-4 space-y-4 text-lg leading-relaxed">
              {form.lead.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
          <div className="bg-surface-sunken relative overflow-hidden rounded-2xl p-5 sm:p-8">
            <MissionForm locale={locale} formOpen={isFormOpen()} />
          </div>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="border-border border-t py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 id="faq-heading" className={H2}>
            Frequently asked questions
          </h2>
          <div className="divide-border border-border mt-8 divide-y border-y">
            {faqs.map(({ q, a }) => (
              <details key={q} className="group">
                <summary className="text-ink focus-visible:outline-ring flex min-h-[44px] cursor-pointer items-center justify-between gap-4 py-4 text-lg font-semibold focus-visible:outline focus-visible:outline-2">
                  {q}
                  <span
                    aria-hidden="true"
                    className="text-brand-700 text-2xl leading-none transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="text-ink-muted pb-5 text-base leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
          <p className="text-ink-muted mt-8 text-base leading-relaxed">
            Already running a mission with others? See{' '}
            <Link href="/missions" className="text-brand-700 underline">
              Missions
            </Link>{' '}
            and{' '}
            <Link href="/action-circles" className="text-brand-700 underline">
              Action Circles
            </Link>{' '}
            on SevaPremi.
          </p>
        </div>
      </section>
    </>
  );
}
