import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale } from 'next-intl/server';
import {
  ArrowDown,
  ArrowRight,
  Bike,
  BookOpen,
  CheckCircle2,
  Clapperboard,
  Clock,
  Compass,
  Gamepad2,
  Hammer,
  Heart,
  HeartHandshake,
  HeartPulse,
  Lightbulb,
  Megaphone,
  MessageCircle,
  MessagesSquare,
  Moon,
  Palette,
  PiggyBank,
  Quote,
  School,
  Share2,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Sprout,
  Sunrise,
  Target,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Card, SectionHeader, cn } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { SITE_URL, alternatesFor, canonicalUrl } from '@/lib/seo/canonical';
import { WHATSAPP_CONTACT_DISPLAY } from '@/lib/constants';
import { SMART_HUMAN_PATH, kidsZeroMobilePhone as c, type Step } from './content';
import { ComposeToWhatsApp } from './_components/ComposeToWhatsApp';
import { LandingViewedTracker } from './_components/LandingViewedTracker';
import { PrintButton } from './_components/PrintButton';
import { Reveal } from './_components/Reveal';
import { RoleChooser } from './_components/RoleChooser';
import { RoleCta, TrackedExternalCta } from './_components/RoleCta';
import { RoleProvider } from './_components/RoleContext';
import { ShareRow } from './_components/ShareRow';
import { StickyBar } from './_components/StickyBar';

// Personas this route serves — drives Smart Visibility / persona-aware UX (rule 11).
export const personas: PersonaKey[] = c.personas;

const ICONS: Record<string, LucideIcon> = {
  Bike,
  BookOpen,
  Clapperboard,
  Clock,
  Compass,
  Gamepad2,
  Hammer,
  Heart,
  HeartHandshake,
  HeartPulse,
  Lightbulb,
  Megaphone,
  MessagesSquare,
  Moon,
  Palette,
  PiggyBank,
  School,
  ShieldAlert,
  Smartphone,
  Sprout,
  Sunrise,
  Target,
  Users,
  Wallet,
};

function Glyph({ name, className }: { name: string; className?: string }) {
  const Cmp = ICONS[name] ?? Sparkles;
  return <Cmp className={className} aria-hidden="true" />;
}

const SHELL = 'mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8';
const PROSE = 'mx-auto w-full max-w-prose px-4 sm:px-6';
const BODY = 'text-lg leading-relaxed';

/** The route's own 1200×630 card, on the canonical (un-prefixed) path. */
const ogImage = (locale: string) => `${canonicalUrl(locale, SMART_HUMAN_PATH)}/opengraph-image`;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    // `absolute` — the title already carries "| SevaPremi"; the layout's
    // "%s · SevaPremi" template would otherwise say it twice.
    title: { absolute: c.seo.title },
    description: c.seo.description,
    keywords: c.seo.keywords,
    alternates: alternatesFor(locale, SMART_HUMAN_PATH),
    openGraph: {
      title: c.seo.title,
      description: c.seo.description,
      url: canonicalUrl(locale, SMART_HUMAN_PATH),
      type: 'website',
      siteName: 'SevaPremi',
      locale,
      // Pinned to the un-prefixed absolute URL: the file-convention default
      // resolves to `/en/…/opengraph-image`, which 307s to the same image.
      images: [{ url: ogImage(locale), width: 1200, height: 630, alt: c.seo.ogAlt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: c.seo.title,
      description: c.seo.description,
      images: [ogImage(locale)],
    },
  };
}

/** One "follow the day" strip: horizontal on desktop, stacked on mobile. */
function DayStrip({ title, steps, tone }: { title: string; steps: Step[]; tone: 'full' | 'open' }) {
  return (
    <div
      className={cn(
        'rounded-2xl p-4 ring-1 sm:p-5',
        tone === 'full'
          ? 'bg-surface-raised ring-border'
          : 'bg-sevapremi-terracotta/5 ring-sevapremi-terracotta/20',
      )}
    >
      {/* h2, not h3 — these sit directly under the page h1, so an h3 here would
          skip a level for anyone navigating by headings. */}
      <h2 className="font-display text-heading text-ink font-bold">{title}</h2>
      <ol className="mt-3 flex flex-col items-start gap-1.5 sm:flex-row sm:flex-wrap sm:items-center">
        {steps.map((step, i) => (
          <li key={step.label} className="flex items-center gap-1.5">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold',
                tone === 'full'
                  ? 'bg-sevapremi-indigoDeep/5 text-ink'
                  : 'bg-surface-raised text-terracotta-800 ring-sevapremi-terracotta/20 ring-1',
              )}
            >
              <Glyph name={step.icon} className="h-4 w-4 shrink-0" />
              {step.label}
            </span>
            {i < steps.length - 1 ? (
              <>
                <ArrowDown
                  className="text-ink-muted h-4 w-4 shrink-0 sm:hidden"
                  aria-hidden="true"
                />
                <ArrowRight
                  className="text-ink-muted hidden h-4 w-4 shrink-0 sm:block"
                  aria-hidden="true"
                />
              </>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** "Over 18? The adult guide — English · हिंदी · मराठी · ગુજરાતી", each label in its own `lang`. */
function AdultGuideLine({
  guide,
  label,
  className,
}: {
  guide: typeof c.footer.adultGuide;
  label: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={className}>
      <p className="text-ink text-base font-semibold">{guide.lead}</p>
      <ul className="mt-1 flex flex-wrap items-center gap-x-4">
        {guide.links.map((link) => (
          <li key={link.href} lang={link.lang}>
            <Link
              href={link.href}
              hrefLang={link.lang}
              className="text-sevapremi-indigoDeep focus-visible:outline-ring inline-flex min-h-[44px] items-center text-base font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Section({
  id,
  labelledBy,
  tinted,
  className,
  children,
}: {
  id: string;
  labelledBy: string;
  tinted?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn(
        'py-12 sm:py-16 print:py-5',
        tinted ? 'bg-surface-sunken' : 'bg-surface',
        className,
      )}
    >
      {children}
    </section>
  );
}

export default async function KidsZeroMobilePhonePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const url = canonicalUrl(locale, SMART_HUMAN_PATH);
  const organization = {
    '@type': 'Organization',
    '@id': `${SITE_URL}#organization`,
    name: 'SevaPremi',
    url: SITE_URL,
  };

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: c.seo.title,
      description: c.seo.description,
      inLanguage: 'en-IN',
      isPartOf: { '@type': 'WebSite', '@id': `${SITE_URL}#website`, url: SITE_URL },
      publisher: organization,
      about: { '@type': 'Thing', name: 'Smart Human — a phone-free childhood programme' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      isPartOf: { '@id': `${url}#webpage` },
      mainEntity: c.faq.items.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    },
  ];

  return (
    <RoleProvider>
      <div className="print-handout bg-surface text-ink">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <LandingViewedTracker locale={locale} />

        {/* ── 1. Hero ──────────────────────────────────────────────────── */}
        <section
          id="hero"
          aria-labelledby="hero-heading"
          className="from-sevapremi-terracotta/10 bg-gradient-to-b to-transparent"
        >
          <div className={cn(SHELL, 'py-10 sm:py-14 lg:py-20 print:py-4')}>
            <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-12 print:grid-cols-2 print:gap-6">
              <div>
                <p className="bg-sevapremi-terracotta/10 text-terracotta-800 mb-5 inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold">
                  {c.hero.eyebrow}
                </p>
                <h1
                  id="hero-heading"
                  className="font-display text-display sm:text-display-lg print:text-title font-bold tracking-tight"
                >
                  {c.hero.headline}
                </h1>
                <p className={cn('text-ink mt-5 font-semibold', BODY)}>{c.hero.subheadline}</p>
                <p className={cn('text-terracotta-800 mt-4 font-semibold', BODY)}>
                  {c.hero.promise}
                </p>

                {/* The chooser sits with the CTA it rewrites, so the headline still
                    leads at 360×640 and the reading order matches the visual one. */}
                <div className="mt-7">
                  <RoleChooser />
                </div>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <RoleCta locale={locale} position="hero" />
                  <TrackedExternalCta
                    locale={locale}
                    href={c.getInvolved.community.href}
                    ctaId="whatsapp_community"
                    position="hero"
                    className="ring-border bg-surface-raised text-ink hover:bg-sevapremi-indigoDeep/5 focus-visible:outline-ring inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-7 py-3 text-base font-semibold shadow-sm ring-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <MessageCircle className="text-whatsapp h-5 w-5" aria-hidden="true" />
                    {c.hero.secondaryCta}
                  </TrackedExternalCta>
                </div>

                <p className="text-ink-muted mt-5 text-base">{c.hero.support}</p>
                <div className="mt-3">
                  <PrintButton locale={locale} />
                </div>
              </div>

              <Reveal className="lg:pt-4">
                <p className="font-display text-title text-terracotta-800 font-bold">
                  {c.hero.strips.tagline}
                </p>
                <div className="mt-4 space-y-4">
                  <DayStrip
                    title={c.hero.strips.full.title}
                    steps={c.hero.strips.full.steps}
                    tone="full"
                  />
                  <DayStrip
                    title={c.hero.strips.open.title}
                    steps={c.hero.strips.open.steps}
                    tone="open"
                  />
                </div>
                <p className={cn('text-ink-muted mt-4', BODY)}>{c.hero.strips.note}</p>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ── 2. The question ──────────────────────────────────────────── */}
        <Section id="question" labelledBy="question-heading" tinted className="print:hidden">
          <div className={PROSE}>
            <Reveal>
              <SectionHeader
                tone="terracotta"
                headingId="question-heading"
                title={c.question.title}
              />
              <p className={cn('text-ink-muted', BODY)}>{c.question.lead}</p>
              <ul className="mt-6 space-y-3">
                {c.question.items.map((q) => (
                  <li key={q} className="flex gap-3">
                    <span
                      className="bg-sevapremi-saffronRule mt-2.5 h-2 w-2 shrink-0 rounded-full"
                      aria-hidden="true"
                    />
                    <span className={cn('text-ink', BODY)}>{q}</span>
                  </li>
                ))}
              </ul>
              <p className="font-display text-title text-terracotta-800 mt-7 font-bold">
                {c.question.close}
              </p>
            </Reveal>
          </div>
        </Section>

        {/* ── 3. The life around the phone ─────────────────────────────── */}
        <Section id="areas" labelledBy="areas-heading" className="print:hidden">
          <div className={SHELL}>
            <Reveal>
              <SectionHeader
                tone="terracotta"
                headingId="areas-heading"
                title={c.areas.title}
                subtitle={c.areas.lead}
              />
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {c.areas.items.map((area) => (
                  <li key={area.title}>
                    <Card interactive={false} className="h-full flex-col gap-3 p-5">
                      <span className="bg-sevapremi-terracotta/10 text-terracotta-700 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
                        <Glyph name={area.icon} className="h-5 w-5" />
                      </span>
                      <h3 className="font-display text-heading text-ink font-bold">{area.title}</h3>
                      <p className="text-ink-muted text-base leading-relaxed">{area.body}</p>
                    </Card>
                  </li>
                ))}
              </ul>

              <div className="bg-surface-sunken ring-border mt-10 rounded-3xl p-6 ring-1 sm:p-8">
                <p className="text-terracotta-800 text-sm font-semibold uppercase tracking-wider">
                  {c.areas.hypothesis.eyebrow}
                </p>
                <h3 className="font-display text-title sm:text-title-lg text-ink mt-2 font-bold">
                  {c.areas.hypothesis.title}
                </h3>
                <p className={cn('text-ink-muted mt-3', BODY)}>{c.areas.hypothesis.body}</p>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {c.areas.hypothesis.keeps.map((keep) => (
                    <li
                      key={keep}
                      className="bg-surface-raised ring-border text-ink inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ring-1"
                    >
                      <CheckCircle2 className="text-success h-4 w-4 shrink-0" aria-hidden="true" />
                      {keep}
                    </li>
                  ))}
                </ul>
                <p className={cn('text-ink mt-5 font-semibold', BODY)}>
                  {c.areas.hypothesis.closing}
                </p>
                <p className="text-ink-muted mt-3 text-base leading-relaxed">
                  {c.areas.hypothesis.caveat}
                </p>
              </div>

              <figure className="mx-auto mt-10 max-w-prose text-center">
                <Quote className="text-sevapremi-saffronRule mx-auto h-7 w-7" aria-hidden="true" />
                <blockquote className="font-display text-title sm:text-title-lg text-ink mt-3 font-bold">
                  {c.areas.pullQuote}
                </blockquote>
              </figure>
            </Reveal>
          </div>
        </Section>

        {/* ── 3b. What's pulling at them ───────────────────────────────── */}
        <Section
          id="pulls"
          labelledBy="pulls-heading"
          className="border-border border-t print:hidden"
        >
          <div className={SHELL}>
            <Reveal>
              <SectionHeader
                tone="terracotta"
                headingId="pulls-heading"
                title={c.pulls.title}
                subtitle={c.pulls.lead}
              />
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {c.pulls.items.map((pull) => (
                  <li key={pull.title}>
                    <Card interactive={false} className="h-full flex-col gap-3 p-5">
                      <span className="bg-sevapremi-terracotta/10 text-terracotta-700 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
                        <Glyph name={pull.icon} className="h-5 w-5" />
                      </span>
                      <h3 className="font-display text-heading text-ink font-bold">{pull.title}</h3>
                      <p className="text-ink-muted text-base leading-relaxed">{pull.body}</p>
                      {pull.link ? (
                        <a
                          href={pull.link.href}
                          className="text-terracotta-700 decoration-sevapremi-terracotta/40 hover:decoration-terracotta-700 focus-visible:outline-ring inline-flex min-h-[44px] items-center gap-1.5 text-base font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          {pull.link.label}
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                      ) : null}
                    </Card>
                  </li>
                ))}
              </ul>
              <p className="text-ink-muted mt-6 max-w-prose text-base leading-relaxed">
                {c.pulls.note}
              </p>
            </Reveal>
          </div>
        </Section>

        {/* ── 3c. What a phone can quietly take ───────────────────────── */}
        <Section
          id="takes"
          labelledBy="takes-heading"
          className="border-border border-t print:hidden"
        >
          <div className={SHELL}>
            <Reveal>
              <SectionHeader
                tone="terracotta"
                headingId="takes-heading"
                title={c.takes.title}
                subtitle={c.takes.lead}
              />
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {c.takes.items.map((take) => (
                  <li key={take.title}>
                    <Card interactive={false} className="h-full flex-col gap-3 p-5">
                      <span className="bg-sevapremi-terracotta/10 text-terracotta-700 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
                        <Glyph name={take.icon} className="h-5 w-5" />
                      </span>
                      <h3 className="font-display text-heading text-ink font-bold">{take.title}</h3>
                      <p className="text-ink-muted text-base leading-relaxed">
                        <span className="text-ink font-semibold">{c.takes.takesLabel}</span>{' '}
                        {take.takes}
                      </p>
                      <p className="text-ink-muted text-base leading-relaxed">
                        <span className="text-ink font-semibold">{c.takes.backLabel}</span>{' '}
                        {take.back}
                      </p>
                    </Card>
                  </li>
                ))}
              </ul>
              <p className="text-ink-muted mt-6 max-w-prose text-base leading-relaxed">
                {c.takes.note}
              </p>
            </Reveal>
          </div>
        </Section>

        {/* ── 4. How it works ──────────────────────────────────────────── */}
        <Section id="levels" labelledBy="levels-heading" tinted>
          <div className={SHELL}>
            <Reveal>
              <SectionHeader
                tone="saffron"
                headingId="levels-heading"
                title={c.levels.title}
                subtitle={c.levels.lead}
              />
              <p className="font-display text-title text-terracotta-800 mb-5 font-bold uppercase tracking-wide">
                {c.levels.tagline}
              </p>
              <ol className="grid gap-4 lg:grid-cols-3 print:grid-cols-3 print:gap-3">
                {c.levels.items.map((level) => (
                  <li key={level.n}>
                    <Card interactive={false} className="h-full flex-col gap-3 p-6">
                      <span className="bg-saffron-100 text-saffron-800 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
                        <Glyph name={level.icon} className="h-5 w-5" />
                      </span>
                      <p className="text-ink-muted text-sm font-semibold uppercase tracking-wider">
                        {level.n}
                      </p>
                      <h3 className="font-display text-heading-lg text-ink font-bold">
                        {level.name}
                      </h3>
                      <p className="text-terracotta-800 text-base font-semibold">{level.promise}</p>
                      <p className="text-ink-muted text-base leading-relaxed">{level.body}</p>
                    </Card>
                  </li>
                ))}
              </ol>

              <p className="text-ink-muted mt-6 text-base">{c.levels.levelThreeLead}</p>
              <ul className="mt-3 flex flex-wrap gap-3">
                {c.levels.levelThreeLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-terracotta-700 decoration-sevapremi-terracotta/40 hover:decoration-terracotta-700 focus-visible:outline-ring inline-flex min-h-[44px] items-center gap-1.5 text-base font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      {link.label}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="bg-surface-raised ring-border mt-10 rounded-3xl p-6 ring-1 sm:p-8">
                <h3 className="font-display text-title text-ink font-bold">
                  {c.levels.paper.title}
                </h3>
                <p className="text-ink-muted mt-2 text-base leading-relaxed">
                  {c.levels.paper.lead}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {c.levels.paper.points.map((point) => (
                    <li key={point} className="flex gap-2.5">
                      <CheckCircle2
                        className="text-terracotta-700 mt-1 h-5 w-5 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-ink text-base leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>
                <ul className="mt-5 flex flex-wrap gap-4 print:hidden">
                  {c.levels.crossLinks.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-sevapremi-indigoDeep focus-visible:outline-ring inline-flex min-h-[44px] items-center gap-1.5 text-base font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        {link.label}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </Section>

        {/* ── 5. Co-creation + the compose block ───────────────────────── */}
        <Section id="cocreate" labelledBy="cocreate-heading">
          <div className={SHELL}>
            <Reveal>
              <SectionHeader
                tone="terracotta"
                headingId="cocreate-heading"
                title={c.cocreate.title}
              />
              <div className="max-w-prose space-y-3 print:hidden">
                {c.cocreate.trust.map((line) => (
                  <p key={line} className={cn('text-ink-muted', BODY)}>
                    {line}
                  </p>
                ))}
              </div>

              <div className="mt-8 grid gap-8 lg:grid-cols-2">
                <div className="print:hidden">
                  <h3 className="font-display text-heading-lg text-ink font-bold">
                    {c.cocreate.questionsTitle}
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {c.cocreate.questions.map((q) => (
                      <li key={q} className="flex gap-3">
                        <span
                          className="bg-sevapremi-saffronRule mt-2.5 h-2 w-2 shrink-0 rounded-full"
                          aria-hidden="true"
                        />
                        <span className="text-ink text-base leading-relaxed">{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-surface-sunken ring-border rounded-3xl p-6 ring-1 sm:p-8">
                  <p className="text-terracotta-800 text-sm font-semibold uppercase tracking-wider">
                    {c.cocreate.workshop.eyebrow}
                  </p>
                  <h3 className="font-display text-title text-ink mt-2 font-bold">
                    {c.cocreate.workshop.title}
                  </h3>
                  <dl className="mt-4 space-y-2">
                    {c.cocreate.workshop.meta.map((row) => (
                      <div key={row.label} className="flex flex-wrap gap-x-2 text-base">
                        <dt className="text-ink-muted font-semibold">{row.label}:</dt>
                        <dd className="text-ink">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <h4 className="font-display text-heading text-ink mt-6 font-bold">
                    {c.cocreate.workshop.outcomesTitle}
                  </h4>
                  <ul className="mt-3 space-y-2.5">
                    {c.cocreate.workshop.outcomes.map((o) => (
                      <li key={o} className="flex gap-2.5">
                        <CheckCircle2
                          className="text-terracotta-700 mt-1 h-5 w-5 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-ink text-base leading-relaxed">{o}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div id="join" className="mt-10 scroll-mt-28">
                <ComposeToWhatsApp locale={locale} intent="workshop" />
              </div>
            </Reveal>
          </div>
        </Section>

        {/* ── 6. What you get + the community ──────────────────────────── */}
        <Section
          id="get-involved"
          labelledBy="get-involved-heading"
          tinted
          className="print:hidden"
        >
          <div className={SHELL}>
            <Reveal>
              <SectionHeader
                tone="primary"
                headingId="get-involved-heading"
                title={c.getInvolved.title}
                subtitle={c.getInvolved.lead}
              />
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {c.getInvolved.items.map((item) => (
                  <li
                    key={item}
                    className="bg-surface-raised ring-border flex gap-2.5 rounded-2xl p-4 ring-1"
                  >
                    <CheckCircle2
                      className="text-success mt-0.5 h-5 w-5 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-ink text-base leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
              <p className="text-ink-muted mt-5 text-base leading-relaxed">{c.getInvolved.note}</p>

              <div className="bg-surface-raised ring-border mt-8 flex flex-col gap-4 rounded-3xl p-6 ring-1 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                <div>
                  <h3 className="font-display text-title text-ink font-bold">
                    {c.getInvolved.community.title}
                  </h3>
                  <p className="text-ink-muted mt-2 max-w-prose text-base leading-relaxed">
                    {c.getInvolved.community.body}
                  </p>
                </div>
                <TrackedExternalCta
                  locale={locale}
                  href={c.getInvolved.community.href}
                  ctaId="whatsapp_community"
                  position="get-involved"
                  className="bg-sevapremi-indigoDeep focus-visible:outline-ring inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full px-7 py-3 text-base font-semibold text-white shadow-sm hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <MessageCircle className="text-whatsapp h-5 w-5" aria-hidden="true" />
                  {c.getInvolved.community.cta}
                </TrackedExternalCta>
              </div>
            </Reveal>
          </div>
        </Section>

        {/* ── 7. Starting with our villages ────────────────────────────── */}
        <Section id="villages" labelledBy="villages-heading" className="print:hidden">
          <div className={SHELL}>
            <Reveal>
              <SectionHeader
                tone="saffron"
                headingId="villages-heading"
                title={c.villages.title}
                subtitle={c.villages.lead}
              />
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {c.villages.items.map((item) => (
                  <li key={item} className="bg-surface-sunken flex gap-2.5 rounded-2xl p-4">
                    <Sprout className="text-success mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="text-ink text-base leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
              <p className="font-display text-title sm:text-title-lg text-terracotta-800 mt-8 max-w-prose font-bold">
                {c.villages.close}
              </p>
              <p className="text-ink-muted mt-3 max-w-prose text-base leading-relaxed">
                {c.villages.ambition}
              </p>
            </Reveal>
          </div>
        </Section>

        {/* ── 8. The parent promise + the final call ───────────────────── */}
        <Section id="promise" labelledBy="promise-heading" tinted className="print:hidden">
          <div className={SHELL}>
            <Reveal>
              <SectionHeader
                tone="indigo"
                headingId="promise-heading"
                title={c.promise.title}
                subtitle={c.promise.lead}
              />
              <p className={cn('text-ink font-semibold', BODY)}>{c.promise.prefix}</p>
              <ul className="mt-4 grid max-w-4xl gap-3 sm:grid-cols-2">
                {c.promise.lines.map((line) => (
                  <li
                    key={line}
                    className="bg-surface-raised ring-border text-ink rounded-2xl px-4 py-3 text-base leading-relaxed ring-1"
                  >
                    {line}
                  </li>
                ))}
              </ul>
              <p className={cn('text-ink mt-6 font-semibold', BODY)}>{c.promise.close}</p>

              <div className="bg-sevapremi-indigoDeep mt-10 rounded-3xl px-6 py-10 text-center sm:px-10">
                <p className="font-display text-title sm:text-display font-bold text-white">
                  {c.finalCall.line1}
                </p>
                <p className="font-display text-title sm:text-display mt-1 font-bold text-white">
                  {c.finalCall.line2}
                </p>
                <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
                  <RoleCta locale={locale} position="final" />
                  <TrackedExternalCta
                    locale={locale}
                    href={c.getInvolved.community.href}
                    ctaId="whatsapp_community"
                    position="final"
                    className="focus-visible:outline-ring inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-white/10 px-7 py-3 text-base font-semibold text-white ring-1 ring-white/40 hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                    {c.hero.secondaryCta}
                  </TrackedExternalCta>
                  <a
                    href="#share"
                    className="focus-visible:outline-ring inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-3 text-base font-semibold text-white underline underline-offset-4 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <Share2 className="h-5 w-5" aria-hidden="true" />
                    {c.share.title}
                  </a>
                </div>
              </div>
            </Reveal>
          </div>
        </Section>

        {/* ── Share ────────────────────────────────────────────────────── */}
        <Section id="share" labelledBy="share-heading" className="print:hidden">
          <div className={SHELL}>
            <Reveal>
              <SectionHeader tone="terracotta" headingId="share-heading" title={c.share.title} />
              <ShareRow locale={locale} />
            </Reveal>
          </div>
        </Section>

        {/* ── 9. Suggestions + FAQ + the footer strip ──────────────────── */}
        <Section
          id="suggest"
          labelledBy="suggest-heading"
          tinted
          className="scroll-mt-28 print:hidden"
        >
          <div className={SHELL}>
            <Reveal>
              <SectionHeader
                tone="primary"
                headingId="suggest-heading"
                title={c.suggest.title}
                subtitle={c.suggest.lead}
              />
              <ul className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {c.suggest.prompts.map((p) => (
                  <li
                    key={p}
                    className="bg-surface-raised ring-border text-ink rounded-2xl px-4 py-3 text-base leading-relaxed ring-1"
                  >
                    {p}
                  </li>
                ))}
              </ul>
              <ComposeToWhatsApp locale={locale} intent="suggestion" />
            </Reveal>
          </div>
        </Section>

        <Section id="faq" labelledBy="faq-heading" className="print:hidden">
          <div className={PROSE}>
            <SectionHeader tone="indigo" headingId="faq-heading" title={c.faq.title} />
            <div className="divide-border divide-y">
              {c.faq.items.map((item) => (
                <details key={item.q} className="group py-4">
                  <summary className="text-ink focus-visible:outline-ring flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
                    {item.q}
                    <ArrowDown
                      className="text-ink-muted h-5 w-5 shrink-0 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="text-ink-muted mt-3 text-base leading-relaxed">{item.a}</p>
                </details>
              ))}
            </div>
            <AdultGuideLine
              guide={c.faq.adultGuide}
              label="Adult guide (from the answers)"
              className="border-border mt-6 border-t pt-6"
            />
          </div>
        </Section>

        <section
          id="kzmp-footer"
          aria-label="About this initiative"
          className="bg-sevapremi-khadi border-border border-t py-10"
        >
          <div className={cn(SHELL, 'text-center')}>
            <p className="text-ink mx-auto max-w-prose text-base leading-relaxed">
              {c.footer.line}
            </p>
            <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 print:hidden">
              {c.footer.links.map((link) => (
                <li key={link.label}>
                  {link.href.startsWith('/') ? (
                    <Link
                      href={link.href}
                      className="text-sevapremi-indigoDeep focus-visible:outline-ring inline-flex min-h-[44px] items-center text-base font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      {link.label}
                    </Link>
                  ) : (
                    <a
                      href={link.href}
                      {...(link.href.startsWith('http')
                        ? { target: '_blank', rel: 'noopener noreferrer' }
                        : {})}
                      className="text-sevapremi-indigoDeep focus-visible:outline-ring inline-flex min-h-[44px] items-center text-base font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
            <AdultGuideLine
              guide={c.footer.adultGuide}
              label="Adult guide (footer)"
              className="mt-4 flex flex-col items-center print:hidden"
            />
            <p className="text-ink-muted mt-4 hidden text-sm print:block">
              {WHATSAPP_CONTACT_DISPLAY} · {`${SITE_URL}${SMART_HUMAN_PATH}`}
            </p>
          </div>
        </section>

        <StickyBar locale={locale} />
      </div>
    </RoleProvider>
  );
}
