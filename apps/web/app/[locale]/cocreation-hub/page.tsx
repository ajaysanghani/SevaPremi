import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale } from 'next-intl/server';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  CircleDot,
  Clapperboard,
  Cpu,
  Flag,
  Flame,
  FolderKanban,
  Gauge,
  GraduationCap,
  Hammer,
  HandCoins,
  Handshake,
  HeartHandshake,
  Home,
  Landmark,
  Library,
  Lightbulb,
  LineChart,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  Network,
  PenTool,
  RefreshCw,
  Rocket,
  ShoppingBag,
  Sparkles,
  Target,
  Trees,
  Trophy,
  UserPlus,
  UserRound,
  Users,
  UsersRound,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import { Card, Chip, SectionHeader, buttonVariants, cn } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { CONTACT_EMAIL, WHATSAPP_CONTACT_DISPLAY, waContactUrl } from '@/lib/constants';
import { hubLanding } from './content';
import { FaqAccordion } from './_components/FaqAccordion';
import { HubApplyForm } from './_components/HubApplyForm';
import { LandingViewedTracker } from './_components/LandingViewedTracker';
import { StickyApplyBar } from './_components/StickyApplyBar';
import { TrackedCta } from './_components/TrackedCta';

// Personas this route serves — drives Smart Visibility / persona-aware UX (rule 11).
export const personas: PersonaKey[] = ['leader', 'connector', 'expert'];

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

const ICONS: Record<string, LucideIcon> = {
  Award,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  CircleDot,
  Clapperboard,
  Cpu,
  Flag,
  Flame,
  FolderKanban,
  Gauge,
  GraduationCap,
  Hammer,
  HandCoins,
  Handshake,
  HeartHandshake,
  Home,
  Landmark,
  Library,
  Lightbulb,
  LineChart,
  MapPin,
  Megaphone,
  Network,
  PenTool,
  RefreshCw,
  Rocket,
  ShoppingBag,
  Sparkles,
  Target,
  Trees,
  Trophy,
  UserPlus,
  UserRound,
  Users,
  UsersRound,
  Warehouse,
};

function Glyph({ name, className }: { name: string; className?: string }) {
  const Cmp = ICONS[name] ?? Sparkles;
  return <Cmp className={className} aria-hidden="true" />;
}

const SHELL = 'mx-auto max-w-6xl px-4 sm:px-6 lg:px-8';
const PROSE = 'mx-auto max-w-3xl px-4 sm:px-6 lg:px-8';
const ICON_CHIP =
  'bg-sevapremi-indigoDeep/[0.07] text-sevapremi-indigoDeep inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { seo } = hubLanding;
  const canonical = `/${locale}/cocreation-hub`;
  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: {
      canonical,
      languages: {
        'en-IN': '/en/cocreation-hub',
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

export default async function CoCreationHubPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const c = hubLanding;

  const jsonLdPage = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: c.seo.title,
    description: c.seo.description,
    keywords: c.seo.keywords.join(', '),
    inLanguage: locale,
    publisher: { '@type': 'Organization', name: 'SevaPremi', url: APP_URL },
    mainEntityOfPage: `${APP_URL}/${locale}/cocreation-hub`,
  };

  const jsonLdFaq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: c.faq.items.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };

  const applyWhatsappHref = waContactUrl(c.apply.whatsappMessage);
  const orientationHref = waContactUrl(c.hero.orientationWhatsappMessage);
  const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    c.apply.emailSubject,
  )}&body=${encodeURIComponent(c.apply.emailBody)}`;

  const headlineParts = c.hero.headline.split('CoCreation Hub');

  return (
    <div className="text-sevapremi-indigoDeep bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdPage) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdFaq) }}
      />
      <LandingViewedTracker locale={locale} />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section
        id="hero"
        aria-labelledby="hero-heading"
        className="from-sevapremi-indigoDeep/[0.06] relative overflow-hidden bg-gradient-to-b to-transparent"
      >
        <div className={cn(SHELL, 'py-16 sm:py-20 lg:py-24')}>
          <p className="bg-sevapremi-indigoDeep/[0.07] mb-5 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            {c.hero.eyebrow}
          </p>
          <h1
            id="hero-heading"
            className="font-display max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl"
          >
            {headlineParts.length > 1 ? (
              <>
                {headlineParts[0]}
                <span className="whitespace-nowrap">
                  Co<span className="text-sevapremi-saffronRule">Creation</span> Hub
                </span>
                {headlineParts[1]}
              </>
            ) : (
              c.hero.headline
            )}
          </h1>
          <p className="mt-4 max-w-2xl text-lg font-semibold sm:text-xl">{c.hero.subheadline}</p>
          <p className="text-sevapremi-indigoDeep/80 mt-5 max-w-2xl text-base leading-relaxed sm:text-lg">
            {c.hero.supporting}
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
              href="#apply"
              locale={locale}
              ctaId="apply"
              ctaPosition="hero"
              className={buttonVariants({ variant: 'solid', tone: 'indigo', size: 'lg' })}
            >
              {c.hero.primaryCta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </TrackedCta>
            <TrackedCta
              kind="external"
              href={orientationHref}
              newTab
              locale={locale}
              ctaId="orientation"
              ctaPosition="hero"
              className={buttonVariants({ variant: 'outline', tone: 'indigo', size: 'lg' })}
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              {c.hero.secondaryCta}
            </TrackedCta>
          </div>
        </div>
      </section>

      {/* ── What is a CoCreation Hub ─────────────────────────────────────── */}
      <section id="what" aria-labelledby="what-heading" className="py-16 sm:py-20">
        <div className={PROSE}>
          <SectionHeader tone="indigo" headingId="what-heading" title={c.whatIs.title} />
          {c.whatIs.paragraphs.map((p) => (
            <p
              key={p.slice(0, 24)}
              className="text-sevapremi-indigoDeep/85 mb-4 text-base leading-relaxed sm:text-lg"
            >
              {p}
            </p>
          ))}
          <p className="text-sevapremi-indigoDeep/70 mt-6 text-sm font-semibold uppercase tracking-wider">
            The shared ecosystem every Hub plugs into
          </p>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {[
              { label: 'Problem Library', href: '/problems' },
              { label: 'Solution Blueprints', href: '/solution-blueprints' },
              { label: 'Action Circles', href: '/action-circles' },
              { label: 'Community Stories', href: '/stories' },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="border-sevapremi-indigoDeep/15 hover:border-sevapremi-indigoDeep/40 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border bg-white px-4 py-2 text-sm font-medium transition-colors"
              >
                {l.label}
                <ArrowUpRight
                  className="text-sevapremi-indigoDeep/50 h-3.5 w-3.5"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Who can start a Hub ──────────────────────────────────────────── */}
      <section id="who" aria-labelledby="who-heading" className="bg-sevapremi-khadi py-16 sm:py-20">
        <div className={SHELL}>
          <SectionHeader
            tone="indigo"
            headingId="who-heading"
            title={c.who.title}
            subtitle={c.who.lead}
          />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {c.who.cards.map((card) => (
              <li key={card.title}>
                <Card interactive={false} className="h-full flex-col gap-3 p-6">
                  <span className={ICON_CHIP}>
                    <Glyph name={card.icon} className="h-5 w-5" />
                  </span>
                  <h3 className="font-display text-heading text-ink font-bold">{card.title}</h3>
                  <p className="text-sevapremi-indigoDeep/80 text-sm leading-relaxed">
                    {card.description}
                  </p>
                  <p className="text-sevapremi-indigoDeep/70 text-xs leading-relaxed">
                    <span className="font-semibold uppercase tracking-wide">Who joins: </span>
                    {card.participants}
                  </p>
                  {card.href ? (
                    <Link
                      href={card.href}
                      className="text-sevapremi-indigoDeep mt-auto inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline"
                    >
                      Deep-dive for your kind of organization
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────────── */}
      <section id="how-it-works" aria-labelledby="how-heading" className="py-16 sm:py-20">
        <div className={PROSE}>
          <SectionHeader
            tone="indigo"
            headingId="how-heading"
            title={c.howItWorks.title}
            subtitle={c.howItWorks.lead}
          />
          <ol className="relative space-y-0">
            {c.howItWorks.steps.map((step, i) => {
              const isLast = i === c.howItWorks.steps.length - 1;
              return (
                <li key={step.title} className="relative flex gap-4 pb-8 last:pb-0 sm:gap-5">
                  {!isLast ? (
                    <span
                      className="bg-sevapremi-indigoDeep/15 absolute left-[21px] top-11 h-[calc(100%-2.75rem)] w-px sm:left-[23px]"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span
                    className={cn(
                      'font-display z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold sm:h-12 sm:w-12',
                      isLast
                        ? 'bg-saffron-700 text-white'
                        : 'bg-sevapremi-indigoDeep/[0.07] text-sevapremi-indigoDeep',
                    )}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="pt-1">
                    <h3 className="font-display text-heading text-ink flex items-center gap-2 font-bold">
                      <Glyph name={step.icon} className="text-sevapremi-indigoDeep/60 h-4 w-4" />
                      {step.title}
                    </h3>
                    <p className="text-sevapremi-indigoDeep/80 mt-1 text-sm leading-relaxed sm:text-base">
                      {step.body}
                    </p>
                    {step.href ? (
                      <Link
                        href={step.href}
                        className="text-sevapremi-indigoDeep mt-1 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline"
                      >
                        See it on SevaPremi
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="text-sevapremi-indigoDeep/70 mt-6 text-sm">{c.howItWorks.repeatNote}</p>
        </div>
      </section>

      {/* ── Working Circles ──────────────────────────────────────────────── */}
      <section
        id="circles"
        aria-labelledby="circles-heading"
        className="bg-sevapremi-indigoDeep/[0.04] py-16 sm:py-20"
      >
        <div className={SHELL}>
          <SectionHeader
            tone="indigo"
            headingId="circles-heading"
            title={c.circles.title}
            subtitle={c.circles.lead}
          />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {c.circles.cards.map((circle) => (
              <li key={circle.name}>
                <Card interactive={false} className="h-full flex-col gap-4 p-6">
                  <span className={ICON_CHIP}>
                    <Glyph name={circle.icon} className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-heading text-ink font-bold">{circle.name}</h3>
                    <p className="text-sevapremi-indigoDeep/80 mt-1.5 text-sm leading-relaxed">
                      {circle.purpose}
                    </p>
                  </div>
                  <ul className="flex flex-wrap gap-1.5">
                    {circle.activities.map((a) => (
                      <li key={a}>
                        <Chip
                          tone="label"
                          className="bg-sevapremi-indigoDeep/[0.06] text-sevapremi-indigoDeep/80 ring-sevapremi-indigoDeep/10 px-2.5 py-0.5 text-xs ring-1"
                        >
                          {a}
                        </Chip>
                      </li>
                    ))}
                  </ul>
                  {circle.link ? (
                    <Link
                      href={circle.link.href}
                      className="text-sevapremi-indigoDeep mt-auto inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline"
                    >
                      {circle.link.label}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
          <p className="text-sevapremi-indigoDeep/70 mt-5 text-sm">{c.circles.note}</p>
        </div>
      </section>

      {/* ── Hub structure ────────────────────────────────────────────────── */}
      <section id="structure" aria-labelledby="structure-heading" className="py-16 sm:py-20">
        <div className={SHELL}>
          <SectionHeader
            tone="indigo"
            headingId="structure-heading"
            title={c.structure.title}
            subtitle={c.structure.lead}
          />
          <div className="grid gap-10 lg:grid-cols-[3fr_2fr] lg:gap-14">
            <ol className="space-y-0">
              {c.structure.ladder.map((rung, i) => {
                const isLast = i === c.structure.ladder.length - 1;
                return (
                  <li key={rung.title} className="relative flex gap-4 pb-6 last:pb-0">
                    {!isLast ? (
                      <span
                        className="bg-sevapremi-indigoDeep/15 absolute left-[21px] top-12 h-[calc(100%-3rem)] w-px"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span
                      className={cn(
                        ICON_CHIP,
                        'z-10 rounded-full bg-white ring-1',
                        'ring-sevapremi-indigoDeep/15',
                      )}
                    >
                      <Glyph name={rung.icon} className="h-5 w-5" />
                    </span>
                    <div className="pt-0.5">
                      <h3 className="font-display text-heading text-ink font-bold">{rung.title}</h3>
                      <p className="text-sevapremi-indigoDeep/80 mt-1 text-sm leading-relaxed">
                        {rung.body}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
            <div className="border-sevapremi-indigoDeep/10 h-fit rounded-2xl border bg-white/70 p-6">
              <h3 className="font-display text-heading text-ink font-bold">
                {c.structure.rolesTitle}
              </h3>
              <ul className="mt-4 flex flex-wrap gap-2.5">
                {c.structure.roles.map((role) =>
                  role.href ? (
                    <li key={role.label}>
                      <Link
                        href={role.href}
                        className="border-sevapremi-indigoDeep/15 hover:border-sevapremi-indigoDeep/40 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border bg-white px-3.5 py-1.5 text-sm font-medium transition-colors"
                      >
                        {role.label}
                        <ArrowUpRight
                          className="text-sevapremi-indigoDeep/50 h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ) : (
                    <li
                      key={role.label}
                      className="border-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep/85 inline-flex items-center rounded-full border bg-white/70 px-3.5 py-1.5 text-sm"
                    >
                      {role.label}
                    </li>
                  ),
                )}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── The rhythm of a Hub ──────────────────────────────────────────── */}
      <section
        id="activities"
        aria-labelledby="activities-heading"
        className="bg-sevapremi-khadi py-16 sm:py-20"
      >
        <div className={SHELL}>
          <SectionHeader
            tone="indigo"
            headingId="activities-heading"
            title={c.activities.title}
            subtitle={c.activities.lead}
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {c.activities.columns.map((col) => (
              <Card key={col.cadence} interactive={false} className="h-full flex-col gap-4 p-6">
                <span className={ICON_CHIP}>
                  <Glyph name={col.icon} className="h-5 w-5" />
                </span>
                <h3 className="font-display text-heading text-ink font-bold">{col.cadence}</h3>
                <ul className="space-y-2">
                  {col.items.map((item) => (
                    <li
                      key={item}
                      className="text-sevapremi-indigoDeep/80 flex gap-2 text-sm leading-snug"
                    >
                      <span
                        className="bg-sevapremi-saffronRule mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ── Example Hub (illustrative) ───────────────────────────────────── */}
      <section id="example" aria-labelledby="example-heading" className="py-16 sm:py-20">
        <div className={SHELL}>
          <div className="border-sevapremi-indigoDeep/10 rounded-3xl border bg-white p-6 shadow-sm sm:p-10">
            <span className="bg-saffron-50 text-saffron-700 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {c.example.chip}
            </span>
            <h2
              id="example-heading"
              className="font-display mt-4 text-3xl font-bold tracking-tight sm:text-4xl"
            >
              {c.example.title}
            </h2>
            <p className="text-sevapremi-indigoDeep/75 mt-3 max-w-2xl text-sm leading-relaxed sm:text-base">
              {c.example.lead}
            </p>
            <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
              {c.example.stats.map((s) => (
                <div key={s.label} className="flex flex-col">
                  <dt className="text-sevapremi-indigoDeep/70 order-last text-xs font-semibold uppercase tracking-wide">
                    {s.label}
                  </dt>
                  <dd className="font-display text-4xl font-bold sm:text-5xl">{s.value}</dd>
                </div>
              ))}
            </dl>
            <p className="border-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep mt-8 border-t pt-6 text-base font-semibold sm:text-lg">
              {c.example.impact}
            </p>
          </div>
        </div>
      </section>

      {/* ── Benefits ─────────────────────────────────────────────────────── */}
      <section
        id="benefits"
        aria-labelledby="benefits-heading"
        className="bg-sevapremi-indigoDeep/[0.04] py-16 sm:py-20"
      >
        <div className={SHELL}>
          <SectionHeader
            tone="indigo"
            headingId="benefits-heading"
            title={c.benefits.title}
            subtitle={c.benefits.lead}
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {c.benefits.groups.map((group) => (
              <Card key={group.audience} interactive={false} className="h-full flex-col gap-4 p-6">
                <span className={ICON_CHIP}>
                  <Glyph name={group.icon} className="h-5 w-5" />
                </span>
                <h3 className="font-display text-heading text-ink font-bold">
                  For {group.audience}
                </h3>
                <ul className="space-y-2">
                  {group.items.map((item) => (
                    <li
                      key={item}
                      className="text-sevapremi-indigoDeep/80 flex gap-2 text-sm leading-snug"
                    >
                      <CheckCircle2
                        className="text-sevapremi-indigoDeep/60 mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ── Ecosystem ────────────────────────────────────────────────────── */}
      <section id="ecosystem" aria-labelledby="ecosystem-heading" className="py-16 sm:py-20">
        <div className={SHELL}>
          <SectionHeader
            tone="indigo"
            headingId="ecosystem-heading"
            title={c.ecosystem.title}
            subtitle={c.ecosystem.lead}
          />
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {c.ecosystem.nodes.slice(0, 4).map((node) => (
              <EcosystemNodeCard key={node.label} node={node} />
            ))}
            <li className="bg-sevapremi-indigoDeep order-first col-span-2 flex flex-col items-center justify-center gap-1 rounded-2xl p-6 text-center text-white sm:col-span-2 lg:order-none lg:col-span-1 lg:row-span-1">
              <span className="bg-sevapremi-saffronRule h-2 w-2 rounded-full" aria-hidden="true" />
              <span className="font-display text-xl font-bold tracking-tight">
                {c.ecosystem.center}
              </span>
              <span className="text-xs uppercase tracking-widest text-white/70">
                One shared platform
              </span>
            </li>
            {c.ecosystem.nodes.slice(4).map((node) => (
              <EcosystemNodeCard key={node.label} node={node} />
            ))}
            <li className="border-sevapremi-saffronRule/50 text-sevapremi-indigoDeep flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed bg-white p-5 text-center">
              <Flag className="text-sevapremi-saffronRule h-5 w-5" aria-hidden="true" />
              <span className="font-display text-sm font-bold">Your Hub</span>
              <span className="text-sevapremi-indigoDeep/70 text-xs">This seat is open</span>
            </li>
          </ul>
          <p className="text-sevapremi-indigoDeep/70 mt-8 text-center text-sm font-semibold uppercase tracking-wider">
            {c.ecosystem.connectorsTitle}
          </p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2.5">
            {c.ecosystem.connectors.map((item) => (
              <li
                key={item}
                className="border-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep/85 inline-flex items-center gap-1.5 rounded-full border bg-white/70 px-3.5 py-1.5 text-sm"
              >
                <span
                  className="bg-sevapremi-saffronRule h-1.5 w-1.5 rounded-full"
                  aria-hidden="true"
                />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────────── */}
      <section id="faq" aria-labelledby="faq-heading" className="bg-sevapremi-khadi py-16 sm:py-20">
        <div className={PROSE}>
          <SectionHeader
            tone="indigo"
            headingId="faq-heading"
            title={c.faq.title}
            subtitle={c.faq.lead}
          />
          <FaqAccordion items={c.faq.items} locale={locale} />
        </div>
      </section>

      {/* ── Apply ────────────────────────────────────────────────────────── */}
      {/* Structured application form backed by `hub_interest_signals`
          (ADR 021; RLS: insert-public / select-editorial; reviewed at
          /admin/cocreation-hub). WhatsApp/email/orientation remain as the
          talk-first alternates below the form — the form must never be the
          only door. */}
      <section
        id="apply"
        aria-labelledby="apply-heading"
        tabIndex={-1}
        className="scroll-mt-20 bg-indigo-800 text-white focus:outline-none"
      >
        <div className={cn(PROSE, 'py-16 sm:py-20')}>
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            {c.apply.eyebrow}
          </p>
          <h2
            id="apply-heading"
            className="font-display text-3xl font-bold tracking-tight sm:text-4xl"
          >
            {c.apply.title}
          </h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/90">{c.apply.lead}</p>

          <div className="mt-8">
            <HubApplyForm
              locale={locale}
              copy={c.form}
              circleNames={c.circles.cards.map((card) => card.name)}
            />
          </div>

          <p className="mt-10 text-sm font-semibold uppercase tracking-wider text-white/80">
            {c.apply.altLead}
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <TrackedCta
              kind="external"
              href={applyWhatsappHref}
              newTab
              locale={locale}
              ctaId="whatsapp"
              ctaPosition="apply"
              className={buttonVariants({ variant: 'solid', tone: 'success', size: 'lg' })}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {c.apply.whatsappLabel}
            </TrackedCta>
            <TrackedCta
              kind="external"
              href={mailtoHref}
              locale={locale}
              ctaId="email"
              ctaPosition="apply"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-7 py-3 text-base font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              {c.apply.emailLabel}
            </TrackedCta>
            <TrackedCta
              kind="external"
              href={orientationHref}
              newTab
              locale={locale}
              ctaId="orientation"
              ctaPosition="apply"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-7 py-3 text-base font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              {c.apply.orientationLabel}
            </TrackedCta>
          </div>

          <p className="mt-6 text-sm text-white/80">
            WhatsApp{' '}
            <a
              href={applyWhatsappHref}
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
          <p className="mt-2 text-sm text-white/70">{c.apply.reassurance}</p>
        </div>
      </section>

      {/* ── Closing ──────────────────────────────────────────────────────── */}
      <section id="closing" aria-labelledby="closing-heading" className="py-16 sm:py-20">
        <div className={cn(PROSE, 'text-center')}>
          <Network className="text-sevapremi-indigoDeep mx-auto h-8 w-8" aria-hidden="true" />
          <h2
            id="closing-heading"
            className="font-display mx-auto mt-4 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl"
          >
            {c.closing.title}
          </h2>
          <p className="text-sevapremi-indigoDeep/80 mx-auto mt-4 max-w-2xl text-base leading-relaxed sm:text-lg">
            {c.closing.body}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <TrackedCta
              kind="anchor"
              href="#apply"
              locale={locale}
              ctaId="apply"
              ctaPosition="closing"
              className={buttonVariants({ variant: 'solid', tone: 'indigo', size: 'lg' })}
            >
              {c.closing.primaryCta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </TrackedCta>
            <TrackedCta
              kind="external"
              href={orientationHref}
              newTab
              locale={locale}
              ctaId="orientation"
              ctaPosition="closing"
              className={buttonVariants({ variant: 'outline', tone: 'indigo', size: 'lg' })}
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              {c.closing.secondaryCta}
            </TrackedCta>
          </div>
        </div>
      </section>

      <StickyApplyBar label={c.hero.primaryCta} locale={locale} />
    </div>
  );
}

function EcosystemNodeCard({ node }: { node: { label: string; icon: string; href?: string } }) {
  const body = (
    <>
      <Glyph name={node.icon} className="text-sevapremi-indigoDeep/70 h-5 w-5" />
      <span className="font-display text-sm font-bold">{node.label}</span>
    </>
  );
  if (node.href) {
    return (
      <li>
        <Link
          href={node.href}
          className="border-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep hover:border-sevapremi-indigoDeep/40 flex h-full min-h-[44px] flex-col items-center justify-center gap-1.5 rounded-2xl border bg-white p-5 text-center transition-colors"
        >
          {body}
          <span className="text-sevapremi-indigoDeep/70 inline-flex items-center gap-0.5 text-xs">
            Explore
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </Link>
      </li>
    );
  }
  return (
    <li className="border-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep flex flex-col items-center justify-center gap-1.5 rounded-2xl border bg-white p-5 text-center">
      {body}
    </li>
  );
}
