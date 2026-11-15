import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { hasTranslations } from '@sevapremi/i18n';
import { PERSONA_KEYS } from '@sevapremi/validators';
import {
  Camera,
  Mic,
  MessageSquare,
  Eye,
  Megaphone,
  Wrench,
  Sprout,
  ArrowRight,
} from 'lucide-react';
import { Link, type Locale } from '@/i18n/routing';
import { JoinCta } from './_components/join-cta';
import { jsonLdHtml } from '@/components/json-ld';

export const personas = PERSONA_KEYS;

const TYPE_KEYS = [
  { key: 'problem_creator', emoji: '🚯' },
  { key: 'silent_supporter', emoji: '🤐' },
  { key: 'commentator', emoji: '💬' },
  { key: 'showcase_creator', emoji: '📸' },
  { key: 'observer', emoji: '👀' },
  { key: 'voice_raiser', emoji: '📢' },
  { key: 'action_taker', emoji: '🛠️' },
  { key: 'ground_worker', emoji: '🌱' },
] as const;

const DEAL_KEYS = ['hours', 'radius', 'flexible'] as const;

const LADDER = [
  { key: 'observe', Icon: Eye },
  { key: 'voice', Icon: Megaphone },
  { key: 'action', Icon: Wrench },
  { key: 'ground', Icon: Sprout },
] as const;

const INTENT_KEYS = ['observe', 'report', 'group'] as const;

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.sevapremi.com';
const PATH = '/be-a-sevapremi';

function urlFor(locale: string): string {
  return locale === 'en' ? `${BASE_URL}${PATH}` : `${BASE_URL}/${locale}${PATH}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'landing.beASevaPremi.meta' });
  const translated = hasTranslations(locale as Locale);
  const url = urlFor(locale);

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: url,
      languages: {
        en: urlFor('en'),
        'x-default': urlFor('en'),
      },
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
      url,
      type: 'website',
      siteName: 'SevaPremi',
      locale,
    },
    twitter: {
      card: 'summary_large_image',
      title: t('title'),
      description: t('description'),
    },
    robots: translated ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function BeASevaPremiPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('landing.beASevaPremi');

  const ldjson = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${urlFor(locale)}#webpage`,
        url: urlFor(locale),
        name: t('meta.title'),
        description: t('meta.description'),
        inLanguage: locale,
        isPartOf: { '@id': `${BASE_URL}#website` },
      },
      {
        '@type': 'Organization',
        '@id': `${BASE_URL}#organization`,
        name: 'SevaPremi',
        url: BASE_URL,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(ldjson) }}
      />
      <main className="bg-sevapremi-khadi text-sevapremi-indigoDeep relative min-h-screen pb-32 md:pb-20">
        <div className="mx-auto w-full max-w-3xl px-5 pt-10 sm:pt-16 md:px-6">
          {/* HERO */}
          <section className="relative">
            <ChaiDoodle className="text-sevapremi-saffronRule absolute -top-2 end-0 h-16 w-16 opacity-80 md:h-20 md:w-20" />
            <h1 className="text-start text-4xl font-bold uppercase leading-tight tracking-tight sm:text-5xl md:text-6xl">
              {t('hero.headline')}
            </h1>
            <p className="text-saffron-700 mt-3 text-start text-lg font-semibold tracking-wide sm:text-xl md:text-2xl">
              {t('hero.subline')}
            </p>
            <div className="mt-7 space-y-3 text-base leading-relaxed sm:text-lg">
              <p>{t('hero.body1')}</p>
              <p className="text-sevapremi-indigoDeep/85">{t('hero.body2')}</p>
              <p>{t('hero.body3')}</p>
              <p className="font-semibold">{t('hero.body4')}</p>
            </div>
            <div className="mt-8">
              <JoinCta position="hero" label={t('hero.ctaPrimary')} />
              <ul className="text-sevapremi-indigoDeep/85 mt-4 space-y-1 text-sm sm:text-base">
                <li>→ {t('hero.perk1')}</li>
                <li>→ {t('hero.perk2')}</li>
                <li>→ {t('hero.perk3')}</li>
              </ul>
            </div>
          </section>

          {/* THE DEAL */}
          <section className="mt-16 sm:mt-20">
            <h2 className="text-2xl font-semibold uppercase tracking-tight sm:text-3xl">
              {t('deal.heading')}
            </h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-3 sm:gap-4">
              {DEAL_KEYS.map((k) => (
                <li
                  key={k}
                  className="border-sevapremi-indigoDeep/10 rounded-2xl border bg-white/60 p-5"
                >
                  <p className="text-saffron-700 text-sm font-semibold uppercase tracking-wide">
                    {t(`deal.items.${k}.title` as Parameters<typeof t>[0])}
                  </p>
                  <p className="text-sevapremi-indigoDeep/85 mt-2 text-sm sm:text-base">
                    {t(`deal.items.${k}.blurb` as Parameters<typeof t>[0])}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {/* FIRST DAY */}
          <section className="mt-16 sm:mt-20">
            <h2 className="text-2xl font-semibold uppercase tracking-tight sm:text-3xl">
              {t('firstDay.heading')}
            </h2>
            <p className="text-sevapremi-indigoDeep/75 mt-2 text-sm sm:text-base">
              {t('firstDay.subheading')}
            </p>

            <ol className="mt-6 space-y-4">
              {/* Step 1 */}
              <li className="border-sevapremi-indigoDeep/10 rounded-2xl border bg-white/60 p-5">
                <div className="flex items-start gap-4">
                  <StepBadge>1</StepBadge>
                  <div className="flex-1">
                    <p className="text-base font-semibold sm:text-lg">
                      {t('firstDay.steps.one.title')}
                    </p>
                    <ul className="mt-3 space-y-2 text-sm sm:text-base">
                      <li className="flex gap-3">
                        <span aria-hidden>🔴</span>
                        <span>{t('firstDay.steps.one.items.problem')}</span>
                      </li>
                      <li className="flex gap-3">
                        <span aria-hidden>🟢</span>
                        <span>{t('firstDay.steps.one.items.good')}</span>
                      </li>
                      <li className="flex gap-3">
                        <span aria-hidden>🟡</span>
                        <span>{t('firstDay.steps.one.items.person')}</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </li>

              {/* Step 2 */}
              <li className="border-sevapremi-indigoDeep/10 rounded-2xl border bg-white/60 p-5">
                <div className="flex items-start gap-4">
                  <StepBadge>2</StepBadge>
                  <div className="flex-1">
                    <p className="text-base font-semibold sm:text-lg">
                      {t('firstDay.steps.two.title')}
                    </p>
                    <p className="text-sevapremi-indigoDeep/80 mt-2 text-sm sm:text-base">
                      {t('firstDay.steps.two.blurb')}
                    </p>
                    <div className="text-sevapremi-indigoDeep/70 mt-3 flex items-center gap-4 text-xs sm:text-sm">
                      <span className="inline-flex items-center gap-1.5">
                        <Camera aria-hidden className="h-4 w-4" /> Photo
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Mic aria-hidden className="h-4 w-4" /> Voice
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MessageSquare aria-hidden className="h-4 w-4" /> Text
                      </span>
                    </div>
                  </div>
                </div>
              </li>

              {/* Step 3 */}
              <li className="border-sevapremi-saffronRule/30 bg-sevapremi-saffronRule/5 rounded-2xl border p-5">
                <div className="flex items-start gap-4">
                  <StepBadge done>✓</StepBadge>
                  <div className="flex-1">
                    <p className="text-base font-semibold sm:text-lg">
                      {t('firstDay.steps.three.title')}
                    </p>
                    <p className="text-sevapremi-indigoDeep/80 mt-2 text-sm sm:text-base">
                      {t('firstDay.steps.three.blurb')}
                    </p>
                  </div>
                </div>
              </li>
            </ol>
          </section>

          {/* 8 TYPES */}
          <section className="mt-16 sm:mt-20">
            <h2 className="text-2xl font-semibold sm:text-3xl">{t('types.heading')}</h2>
            <p className="text-sevapremi-indigoDeep/80 mt-3 text-base sm:text-lg">
              {t('types.subline')}
            </p>
            <p className="text-saffron-700 mt-4 text-base font-semibold sm:text-lg">
              {t('types.prompt')}
            </p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 sm:gap-4">
              {TYPE_KEYS.map(({ key, emoji }) => (
                <li
                  key={key}
                  className="border-sevapremi-indigoDeep/10 flex gap-4 rounded-2xl border bg-white/60 p-4"
                >
                  <span aria-hidden className="text-2xl leading-none">
                    {emoji}
                  </span>
                  <div>
                    <p className="font-semibold">
                      {t(`types.items.${key}.name` as Parameters<typeof t>[0])}
                    </p>
                    <p className="text-sevapremi-indigoDeep/75 mt-1 text-sm">
                      {t(`types.items.${key}.blurb` as Parameters<typeof t>[0])}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="text-sevapremi-indigoDeep/70 mt-6 text-sm italic">{t('types.closing')}</p>
          </section>

          {/* ORGANIZATIONS → COCREATION HUB */}
          <section className="mt-16 sm:mt-20" aria-label="For organizations">
            <div className="border-sevapremi-indigoDeep/10 flex flex-col gap-4 rounded-2xl border bg-white/60 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div>
                <p className="font-semibold">Represent an organization?</p>
                <p className="text-sevapremi-indigoDeep/75 mt-1 text-sm">
                  Colleges, companies, NGOs and communities start CoCreation Hubs — standing teams
                  that solve local problems together.
                </p>
              </div>
              <Link
                href="/cocreation-hub"
                className="text-sevapremi-indigoDeep inline-flex min-h-[44px] shrink-0 items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
              >
                Start a CoCreation Hub
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </section>

          {/* PROGRESSION */}
          <section className="mt-16 sm:mt-20">
            <h2 className="text-2xl font-semibold sm:text-3xl">{t('progression.heading')}</h2>
            <p className="text-sevapremi-indigoDeep/80 mt-3 text-base sm:text-lg">
              {t('progression.subline')}
            </p>
            <ol className="mt-6 grid grid-cols-4 gap-2 sm:gap-3">
              {LADDER.map(({ key, Icon }, i) => (
                <li
                  key={key}
                  className="border-sevapremi-indigoDeep/10 relative flex flex-col items-center gap-2 rounded-xl border bg-white/60 px-2 py-3 text-center sm:px-3 sm:py-4"
                >
                  <span
                    className="bg-sevapremi-saffronRule/15 text-sevapremi-saffronRule inline-flex h-9 w-9 items-center justify-center rounded-full"
                    aria-hidden
                  >
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  </span>
                  <span className="text-xs font-semibold sm:text-sm">
                    {t(`progression.ladder.${key}` as Parameters<typeof t>[0])}
                  </span>
                  {i < LADDER.length - 1 ? (
                    <span
                      aria-hidden
                      className="text-sevapremi-saffronRule absolute end-[-10px] top-1/2 hidden -translate-y-1/2 text-lg sm:block"
                    >
                      →
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
            <p className="text-sevapremi-indigoDeep/80 mt-6 text-sm italic sm:text-base">
              {t('progression.footnote')}
            </p>
          </section>

          {/* INCLUSIVITY */}
          <section className="border-sevapremi-saffronRule/30 bg-sevapremi-saffronRule/5 mt-16 rounded-2xl border p-6 sm:mt-20 sm:p-8">
            <h2 className="text-2xl font-semibold sm:text-3xl">{t('inclusivity.heading')}</h2>
            <p className="mt-4 text-base leading-relaxed sm:text-lg">{t('inclusivity.body')}</p>
          </section>

          {/* FINAL CTA */}
          <section className="mt-16 sm:mt-24">
            <h2 className="text-2xl font-semibold uppercase tracking-tight sm:text-3xl">
              {t('finalCta.heading')}
            </h2>
            <p className="text-sevapremi-indigoDeep/85 mt-3 text-base sm:text-lg">
              {t('finalCta.subline')}
            </p>
            <div className="mt-7">
              <JoinCta position="final" label={t('finalCta.button')} />
            </div>
            <p className="text-sevapremi-indigoDeep/70 mt-8 text-sm">{t('finalCta.intentLabel')}</p>
            <ul className="mt-3 flex flex-wrap gap-2 sm:gap-3">
              {INTENT_KEYS.map((k) => (
                <li key={k}>
                  <JoinCta
                    position={k}
                    variant="ghost"
                    label={t(`finalCta.intents.${k}` as Parameters<typeof t>[0])}
                  />
                </li>
              ))}
            </ul>
          </section>

          {/* TAGLINE */}
          <p className="text-sevapremi-indigoDeep/80 mt-20 text-center text-xs sm:text-sm">
            {t('tagline')}
          </p>
        </div>

        {/* STICKY MOBILE CTA */}
        <div
          className="bg-sevapremi-khadi/95 border-sevapremi-indigoDeep/10 fixed inset-x-0 bottom-0 z-30 border-t px-4 py-3 backdrop-blur md:hidden"
          data-testid="sticky-cta"
        >
          <JoinCta position="sticky" label={t('stickyCta.button')} fullWidth />
        </div>
      </main>
    </>
  );
}

function StepBadge({ children, done = false }: { children: React.ReactNode; done?: boolean }) {
  return (
    <span
      aria-hidden
      className={[
        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base font-bold',
        done ? 'bg-sevapremi-saffronRule text-white' : 'bg-sevapremi-indigoDeep text-white',
      ].join(' ')}
    >
      {children}
    </span>
  );
}

function ChaiDoodle({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M22 10c0 4-4 4-4 8s4 4 4 8" />
      <path d="M32 8c0 4-4 4-4 8s4 4 4 8" />
      <path d="M42 10c0 4-4 4-4 8s4 4 4 8" />
      <path d="M14 30h32l-3 22a4 4 0 0 1-4 3H21a4 4 0 0 1-4-3L14 30Z" />
      <path d="M46 36c5 0 7 3 7 6s-2 6-7 6" />
      <path d="M10 58h44" />
    </svg>
  );
}
