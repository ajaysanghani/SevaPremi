import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale } from 'next-intl/server';
import {
  ArrowRight,
  Mail,
  MessageCircle,
  Quote,
  CheckCircle2,
  CalendarDays,
  UserRound,
  Users,
  ClipboardCheck,
  Network,
  Compass,
  Handshake,
  Rocket,
  Sparkles,
  HeartHandshake,
  Lightbulb,
  Globe,
  TrendingUp,
  Clock,
  CalendarCheck,
  MessagesSquare,
  Presentation,
  type LucideIcon,
} from 'lucide-react';
import { Card, SectionHeader, Chip, HelpAnchor, buttonVariants, cn } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { CONTACT_EMAIL, WHATSAPP_CONTACT_DISPLAY, waContactUrl } from '@/lib/constants';
import { mentorLanding } from './content';
import { LandingViewedTracker } from './_components/LandingViewedTracker';
import { StickyApplyBar } from './_components/StickyApplyBar';
import { TrackedCta } from './_components/TrackedCta';

// Personas this route serves — drives Smart Visibility / persona-aware UX (rule 11).
export const personas: PersonaKey[] = ['expert', 'leader', 'connector'];

const APP_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.sevapremi.com';

const ICONS: Record<string, LucideIcon> = {
  UserRound,
  Users,
  ClipboardCheck,
  Network,
  Compass,
  Handshake,
  Rocket,
  Sparkles,
  HeartHandshake,
  Lightbulb,
  Globe,
  TrendingUp,
  Clock,
  CalendarCheck,
  MessagesSquare,
  Presentation,
};

function Glyph({ name, className }: { name: string; className?: string }) {
  const Cmp = ICONS[name] ?? Sparkles;
  return <Cmp className={className} aria-hidden="true" />;
}

/** Links the first occurrence of `phrase` inside `text` to the Saathi page. */
function LinkFirst({ text, phrase, href }: { text: string; phrase: string; href: string }) {
  const idx = text.indexOf(phrase);
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <Link
        href={href}
        className="text-terracotta-700 decoration-sevapremi-terracotta/40 hover:decoration-terracotta-700 font-semibold underline underline-offset-4"
      >
        {phrase}
      </Link>
      {text.slice(idx + phrase.length)}
    </>
  );
}

const SHELL = 'mx-auto max-w-5xl px-4 sm:px-6 lg:px-8';
const PROSE = 'mx-auto max-w-3xl px-4 sm:px-6 lg:px-8';
const ICON_CHIP =
  'bg-sevapremi-terracotta/10 text-terracotta-700 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { seo } = mentorLanding;
  const canonical = `/${locale}/be-a-seva-mentor`;
  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: {
      canonical,
      languages: {
        'en-IN': '/en/be-a-seva-mentor',
      },
    },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: canonical,
      type: 'website',
      locale,
    },
    twitter: {
      card: 'summary_large_image',
      title: seo.title,
      description: seo.description,
    },
  };
}

export default async function BeASevaMentorPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const c = mentorLanding;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: c.seo.title,
    description: c.seo.description,
    keywords: c.seo.keywords.join(', '),
    inLanguage: locale,
    author: { '@type': 'Organization', name: 'SevaPremi' },
    publisher: { '@type': 'Organization', name: 'SevaPremi', url: APP_URL },
    articleSection: 'Recruitment',
    mainEntityOfPage: `${APP_URL}/${locale}/be-a-seva-mentor`,
  };

  const whatsappHref = waContactUrl(c.expressInterest.whatsappMessage);
  const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    c.expressInterest.emailSubject,
  )}&body=${encodeURIComponent(c.expressInterest.emailBody)}`;

  const headlineParts = c.hero.headline.split('SevaMentor');

  return (
    <div className="bg-sevapremi-khadi text-sevapremi-indigoDeep">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingViewedTracker locale={locale} />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section
        id="hero"
        aria-labelledby="hero-heading"
        className="from-sevapremi-terracotta/10 relative overflow-hidden bg-gradient-to-b to-transparent"
      >
        <div className={cn(SHELL, 'py-16 sm:py-20 lg:py-24')}>
          <p className="bg-sevapremi-terracotta/10 text-terracotta-800 mb-5 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            {c.hero.eyebrow}
          </p>
          <h1
            id="hero-heading"
            className="font-display max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl"
          >
            {headlineParts.length > 1 ? (
              <>
                {headlineParts[0]}
                <HelpAnchor slug="sevamentor">
                  <span className="text-terracotta-700">SevaMentor</span>
                </HelpAnchor>
                {headlineParts[1]}
              </>
            ) : (
              c.hero.headline
            )}
          </h1>
          <p className="text-terracotta-800 mt-4 max-w-2xl text-lg font-semibold sm:text-xl">
            {c.hero.subheadline}
          </p>
          <p className="text-sevapremi-indigoDeep/80 mt-5 max-w-2xl text-base leading-relaxed sm:text-lg">
            <LinkFirst text={c.hero.supporting} phrase="SevaPremi Saathis" href={c.saathiHref} />
          </p>

          <ul className="mt-7 flex flex-wrap gap-2.5">
            {c.hero.highlights.map((h) => (
              <li
                key={h}
                className="border-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep/80 inline-flex items-center gap-1.5 rounded-full border bg-white/70 px-3 py-1.5 text-sm"
              >
                <span
                  className="bg-sevapremi-saffronRule h-1.5 w-1.5 rounded-full"
                  aria-hidden="true"
                />
                {h}
              </li>
            ))}
          </ul>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <TrackedCta
              kind="anchor"
              href="#express-interest"
              locale={locale}
              ctaId="apply"
              ctaPosition="hero"
              className={buttonVariants({ variant: 'solid', tone: 'terracotta', size: 'lg' })}
            >
              {c.hero.primaryCta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </TrackedCta>
            <TrackedCta
              kind="route"
              href={c.hero.secondaryCta.href}
              locale={locale}
              ctaId="learn_saathi"
              ctaPosition="hero"
              className={buttonVariants({ variant: 'outline', tone: 'indigo', size: 'lg' })}
            >
              {c.hero.secondaryCta.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </TrackedCta>
          </div>
        </div>
      </section>

      {/* ── What is a SevaMentor ─────────────────────────────────────────── */}
      <section id="what" aria-labelledby="what-heading" className="py-16 sm:py-20">
        <div className={PROSE}>
          <SectionHeader tone="terracotta" headingId="what-heading" title={c.whatIs.title} />
          <p className="text-sevapremi-indigoDeep/85 text-base leading-relaxed sm:text-lg">
            <LinkFirst text={c.whatIs.body} phrase="Fellows" href={c.saathiHref} />
          </p>
        </div>
      </section>

      {/* ── How SevaMentors contribute ───────────────────────────────────── */}
      <section
        id="contribute"
        aria-labelledby="contribute-heading"
        className="bg-sevapremi-terracotta/5 py-16 sm:py-20"
      >
        <div className={SHELL}>
          <SectionHeader
            tone="terracotta"
            headingId="contribute-heading"
            title={c.contribute.title}
            subtitle={c.contribute.lead}
          />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {c.contribute.cards.map((card) => (
              <li key={card.title}>
                <Card interactive={false} className="h-full flex-col gap-4 p-6">
                  <span className={ICON_CHIP}>
                    <Glyph name={card.icon} className="h-5 w-5" />
                  </span>
                  <h3 className="font-display text-heading text-ink font-bold">{card.title}</h3>
                  <ul className="space-y-2">
                    {card.points.map((p) => (
                      <li
                        key={p}
                        className="text-sevapremi-indigoDeep/80 flex gap-2 text-sm leading-snug"
                      >
                        <CheckCircle2
                          className="text-terracotta-700 mt-0.5 h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Areas of mentorship ──────────────────────────────────────────── */}
      <section id="areas" aria-labelledby="areas-heading" className="py-16 sm:py-20">
        <div className={SHELL}>
          <SectionHeader
            tone="terracotta"
            headingId="areas-heading"
            title={c.areas.title}
            subtitle={c.areas.lead}
          />
          <ul className="flex flex-wrap gap-2.5">
            {c.areas.items.map((area) => (
              <li key={area}>
                <Chip
                  tone="label"
                  className="bg-sevapremi-terracotta/10 text-terracotta-800 ring-sevapremi-terracotta/20 px-3 py-1 text-sm ring-1"
                >
                  {area}
                </Chip>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Flexible engagement options ──────────────────────────────────── */}
      <section
        id="engagement"
        aria-labelledby="engagement-heading"
        className="bg-sevapremi-terracotta/5 py-16 sm:py-20"
      >
        <div className={SHELL}>
          <SectionHeader
            tone="terracotta"
            headingId="engagement-heading"
            title={c.engagement.title}
            subtitle={c.engagement.lead}
          />
          <div className="grid gap-5 sm:grid-cols-3">
            {c.engagement.tiers.map((tier) => {
              const slug = tier.name.toLowerCase().replace(/[^a-z]/g, '-');
              return (
                <Card
                  key={tier.name}
                  interactive={false}
                  className={cn(
                    'relative h-full flex-col gap-4 p-6',
                    tier.featured && 'ring-sevapremi-terracotta/50 shadow-md ring-2',
                  )}
                >
                  {tier.featured ? (
                    <span className="bg-terracotta-700 absolute right-4 top-4 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
                      Most chosen
                    </span>
                  ) : null}
                  <span className={ICON_CHIP}>
                    <Glyph name={tier.icon} className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-heading-lg text-ink font-bold">
                      <HelpAnchor slug={slug}>{tier.name}</HelpAnchor>
                    </h3>
                    <p className="text-terracotta-700 mt-1 text-sm font-semibold">{tier.cadence}</p>
                  </div>
                  <ul className="space-y-2">
                    {tier.points.map((p) => (
                      <li
                        key={p}
                        className="text-sevapremi-indigoDeep/80 flex gap-2 text-sm leading-snug"
                      >
                        <CheckCircle2
                          className="text-terracotta-700 mt-0.5 h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })}
          </div>
          <p className="text-sevapremi-indigoDeep/70 mt-5 text-sm">{c.engagement.note}</p>
        </div>
      </section>

      {/* ── Why become a SevaMentor ──────────────────────────────────────── */}
      <section id="why" aria-labelledby="why-heading" className="py-16 sm:py-20">
        <div className={SHELL}>
          <SectionHeader tone="terracotta" headingId="why-heading" title={c.why.title} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {c.why.benefits.map((b) => (
              <Card key={b.title} interactive={false} className="h-full flex-col gap-3 p-6">
                <span className={ICON_CHIP}>
                  <Glyph name={b.icon} className="h-5 w-5" />
                </span>
                <h3 className="font-display text-heading text-ink font-bold">{b.title}</h3>
                <p className="text-sevapremi-indigoDeep/80 text-sm leading-relaxed">{b.body}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ── The SevaPremi Fellowship experience ──────────────────────────── */}
      <section
        id="fellowship"
        aria-labelledby="fellowship-heading"
        className="bg-sevapremi-terracotta/5 py-16 sm:py-20"
      >
        <div className={SHELL}>
          <SectionHeader
            tone="terracotta"
            headingId="fellowship-heading"
            title={c.fellowship.title}
            subtitle={c.fellowship.lead}
          />
          <ul className="grid gap-5 sm:grid-cols-3">
            {c.fellowship.sessions.map((s) => (
              <li key={s.title}>
                <Card interactive={false} className="h-full flex-col gap-3 p-6">
                  <span className={ICON_CHIP}>
                    <Glyph name={s.icon} className="h-5 w-5" />
                  </span>
                  <h3 className="font-display text-heading text-ink font-bold">{s.title}</h3>
                  <p className="text-sevapremi-indigoDeep/80 text-sm leading-relaxed">{s.body}</p>
                </Card>
              </li>
            ))}
          </ul>
          <TrackedCta
            kind="route"
            href={c.fellowship.saathiHref}
            locale={locale}
            ctaId="fellowship_saathi"
            ctaPosition="fellowship"
            className="text-terracotta-700 mt-6 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
          >
            {c.fellowship.footnote}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </TrackedCta>
        </div>
      </section>

      {/* ── The Community Steward Challenge ──────────────────────────────── */}
      <section id="steward" aria-labelledby="steward-heading" className="py-16 sm:py-20">
        <div className={PROSE}>
          <SectionHeader
            tone="terracotta"
            headingId="steward-heading"
            title={
              <HelpAnchor slug="community-steward-challenge">{c.stewardChallenge.title}</HelpAnchor>
            }
          />
          <figure className="border-sevapremi-terracotta/20 bg-sevapremi-terracotta/5 rounded-2xl border p-6 sm:p-8">
            <Quote className="text-terracotta-700 h-7 w-7" aria-hidden="true" />
            <blockquote className="font-display text-sevapremi-indigoDeep mt-3 text-xl font-semibold italic leading-snug sm:text-2xl">
              “{c.stewardChallenge.prompt}”
            </blockquote>
          </figure>
          <p className="text-sevapremi-indigoDeep/85 mt-6 text-base">{c.stewardChallenge.lead}</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {c.stewardChallenge.helps.map((h) => (
              <li
                key={h}
                className="border-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep/85 flex items-start gap-2.5 rounded-xl border bg-white/60 p-3.5 text-sm"
              >
                <CheckCircle2
                  className="text-terracotta-700 mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{h}</span>
              </li>
            ))}
          </ul>
          <TrackedCta
            kind="route"
            href={c.stewardChallenge.saathiHref}
            locale={locale}
            ctaId="steward_saathi"
            ctaPosition="steward"
            className="text-terracotta-700 mt-6 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
          >
            {c.stewardChallenge.saathiLinkLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </TrackedCta>
        </div>
      </section>

      {/* ── Who can apply ────────────────────────────────────────────────── */}
      <section
        id="who"
        aria-labelledby="who-heading"
        className="bg-sevapremi-terracotta/5 py-16 sm:py-20"
      >
        <div className={SHELL}>
          <SectionHeader
            tone="terracotta"
            headingId="who-heading"
            title={c.whoCanApply.title}
            subtitle={c.whoCanApply.lead}
          />
          <ul className="flex flex-wrap gap-2.5">
            {c.whoCanApply.roles.map((role) => (
              <li
                key={role}
                className="border-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep/85 rounded-full border bg-white/70 px-3.5 py-1.5 text-sm"
              >
                {role}
              </li>
            ))}
          </ul>
          <p className="text-terracotta-800 bg-sevapremi-terracotta/10 mt-6 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {c.whoCanApply.note}
          </p>
        </div>
      </section>

      {/* ── What the application will ask ─────────────────────────────────── */}
      <section id="questions" aria-labelledby="questions-heading" className="py-16 sm:py-20">
        <div className={PROSE}>
          <SectionHeader
            tone="terracotta"
            headingId="questions-heading"
            title={c.questions.title}
            subtitle={c.questions.lead}
          />
          <ol className="space-y-3">
            {c.questions.items.map((q, i) => (
              <li
                key={q}
                className="border-sevapremi-indigoDeep/10 flex gap-4 rounded-2xl border bg-white/60 p-4 sm:p-5"
              >
                <span className="bg-sevapremi-terracotta/10 text-terracotta-700 font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <p className="text-sevapremi-indigoDeep/85 self-center text-sm sm:text-base">{q}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Express interest ─────────────────────────────────────────────── */}
      {/* TODO(P3.x/sevamentor): replace this WhatsApp/email hand-off with a real
          Express-Interest form — a `mentor_interest_signals` table + RLS policy +
          one happy-path test + one RLS negative test (CLAUDE.md rules 1 & 7),
          mirroring the Saathi `ExpressInterestForm` + `submitSaathiInterest` action.
          Out of scope for this marketing-page slice. */}
      <section
        id="express-interest"
        aria-labelledby="express-interest-heading"
        tabIndex={-1}
        className="bg-terracotta-800 scroll-mt-20 text-white focus:outline-none"
      >
        <div className={cn(PROSE, 'py-16 sm:py-20')}>
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            {c.expressInterest.eyebrow}
          </p>
          <h2
            id="express-interest-heading"
            className="font-display text-3xl font-bold tracking-tight sm:text-4xl"
          >
            {c.expressInterest.title}
          </h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/90">
            {c.expressInterest.lead}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <TrackedCta
              kind="external"
              href={whatsappHref}
              newTab
              locale={locale}
              ctaId="whatsapp"
              ctaPosition="express-interest"
              className={buttonVariants({ variant: 'solid', tone: 'success', size: 'lg' })}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {c.expressInterest.whatsappLabel}
            </TrackedCta>
            <TrackedCta
              kind="external"
              href={mailtoHref}
              locale={locale}
              ctaId="email"
              ctaPosition="express-interest"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-7 py-3 text-base font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              {c.expressInterest.emailLabel}
            </TrackedCta>
          </div>

          <p className="mt-6 text-sm text-white/80">
            WhatsApp{' '}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline underline-offset-4"
            >
              {WHATSAPP_CONTACT_DISPLAY}
            </a>{' '}
            · Email{' '}
            <a href={mailtoHref} className="font-semibold underline underline-offset-4">
              {CONTACT_EMAIL}
            </a>
          </p>
          <p className="mt-2 text-sm text-white/70">{c.expressInterest.reassurance}</p>
        </div>
      </section>

      {/* ── Closing ──────────────────────────────────────────────────────── */}
      <section id="closing" aria-labelledby="closing-heading" className="py-16 sm:py-20">
        <div className={cn(PROSE, 'text-center')}>
          <CalendarDays className="text-terracotta-700 mx-auto h-8 w-8" aria-hidden="true" />
          <h2
            id="closing-heading"
            className="font-display text-sevapremi-indigoDeep mx-auto mt-4 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl"
          >
            {c.closing.title}
          </h2>
          <p className="text-sevapremi-indigoDeep/80 mx-auto mt-4 max-w-2xl text-base leading-relaxed sm:text-lg">
            {c.closing.body}
          </p>
          <div className="mt-8 flex justify-center">
            <TrackedCta
              kind="anchor"
              href="#express-interest"
              locale={locale}
              ctaId="apply"
              ctaPosition="closing"
              className={buttonVariants({ variant: 'solid', tone: 'terracotta', size: 'lg' })}
            >
              {c.closing.primaryCta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </TrackedCta>
          </div>
          <p className="text-sevapremi-indigoDeep/70 mt-6 text-sm">
            Represent a college, company or community?{' '}
            <TrackedCta
              kind="route"
              href="/cocreation-hub"
              locale={locale}
              ctaId="cocreation_hub"
              ctaPosition="closing"
              className="text-terracotta-700 font-semibold underline-offset-4 hover:underline"
            >
              Start a CoCreation Hub
            </TrackedCta>{' '}
            and bring SevaMentors to your whole team.
          </p>
        </div>
      </section>

      <StickyApplyBar label={c.hero.primaryCta} locale={locale} />
    </div>
  );
}
