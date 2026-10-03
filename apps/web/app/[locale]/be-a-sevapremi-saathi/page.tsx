import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale } from 'next-intl/server';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  BarChart3,
  BookOpenCheck,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileSearch,
  Globe,
  GraduationCap,
  Handshake,
  Heart,
  HeartHandshake,
  IndianRupee,
  Mail,
  Megaphone,
  MessagesSquare,
  Presentation,
  Sparkles,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { HelpAnchor } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { fellowship } from './content';
import { ExpressInterestForm } from './_components/ExpressInterestForm';
import { FaqAccordion } from './_components/FaqAccordion';
import { ViewportTracker } from './_components/ViewportTracker';
import { StickyApplyBar } from './_components/StickyApplyBar';
import { LandingViewedTracker } from './_components/LandingViewedTracker';

export const personas: PersonaKey[] = ['leader', 'connector', 'sevapremi'];

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

const ICONS: Record<string, LucideIcon> = {
  Award,
  BadgeCheck,
  BarChart3,
  BookOpenCheck,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileSearch,
  Globe,
  GraduationCap,
  Handshake,
  Heart,
  HeartHandshake,
  IndianRupee,
  Megaphone,
  MessagesSquare,
  Presentation,
  Sparkles,
  TrendingUp,
  Users,
};

function Glyph({ name, className }: { name: string; className?: string }) {
  const Cmp = ICONS[name] ?? Sparkles;
  return <Cmp className={className} aria-hidden="true" />;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { meta } = fellowship;
  const canonical = `/${locale}/be-a-sevapremi-saathi`;
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical,
      languages: {
        'en-IN': '/en/be-a-sevapremi-saathi',
      },
    },
    openGraph: {
      title: meta.ogTitle,
      description: meta.ogDescription,
      url: canonical,
      type: 'website',
      locale,
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.ogTitle,
      description: meta.ogDescription,
    },
  };
}

export default async function SaathiFellowshipPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const c = fellowship;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOccupationalProgram',
    name: c.programName,
    description: c.meta.description,
    inLanguage: locale,
    provider: { '@type': 'Organization', name: 'SevaPremi', url: APP_URL },
    timeToComplete: 'PT500H',
    educationalProgramMode: 'hybrid',
    maximumEnrollment: 15,
    occupationalCategory: 'Community leadership',
    offers: {
      '@type': 'Offer',
      category: 'Fellowship fee',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: 1200,
        priceCurrency: 'INR',
        unitText: 'MONTH',
      },
    },
    url: `${APP_URL}/${locale}/be-a-sevapremi-saathi`,
  };

  return (
    <div className="bg-white text-gray-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingViewedTracker locale={locale} />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section
        id="hero"
        className="border-b border-gray-100 bg-gradient-to-b from-indigo-50/50 to-white"
      >
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <p className="mb-4 inline-flex rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-900">
            {c.hero.eyebrow}
          </p>
          <h1 className="mb-6 text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            {c.hero.title}
          </h1>
          <p className="mb-4 max-w-2xl text-base leading-relaxed text-gray-700 sm:text-lg">
            {c.hero.body}
          </p>
          <p className="mb-8 max-w-2xl text-base leading-relaxed text-gray-700 sm:text-lg">
            {c.hero.body2}
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <a
              href="#express-interest"
              data-cta="hero"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-indigo-900 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              {c.hero.primaryCta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <Link
              href="/saathi/apply"
              data-cta="hero-apply"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-indigo-300 bg-white px-6 py-3 text-sm font-semibold text-indigo-900 hover:bg-indigo-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              {c.hero.applyCta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={`mailto:${c.contactEmail}`}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-gray-200 px-6 py-3 text-sm font-medium text-gray-800 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              {c.hero.secondaryCta}
            </a>
            <Link
              href="/help/saathi"
              className="inline-flex min-h-[44px] items-center justify-center px-2 py-3 text-sm font-medium text-indigo-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              {c.hero.tertiaryCta}
            </Link>
          </div>
        </div>
      </section>

      {/* ── Fellowship at a glance ──────────────────────────────────────── */}
      <ViewportTracker sectionId="details" locale={locale}>
        <section id="details" className="border-b border-gray-100">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="mb-10 text-2xl font-bold tracking-tight sm:text-3xl">
              {c.details.title}
            </h2>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {c.details.facts.map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-lg border border-gray-100 bg-white p-5 shadow-sm"
                >
                  <Glyph name={fact.icon} className="mb-3 h-6 w-6 text-indigo-700" />
                  <dt className="mb-1 text-xs uppercase tracking-wider text-gray-500">
                    {fact.label}
                  </dt>
                  <dd className="text-sm font-semibold text-gray-900">
                    {fact.href ? (
                      <Link
                        href={fact.href as never}
                        className="text-indigo-900 underline decoration-indigo-300 underline-offset-4 hover:decoration-indigo-700"
                      >
                        {fact.value}
                      </Link>
                    ) : (
                      fact.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </ViewportTracker>

      {/* ── The role you grow into ──────────────────────────────────────── */}
      <ViewportTracker sectionId="role" locale={locale}>
        <section id="role" className="border-b border-gray-100 bg-gray-50">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl">
              <HelpAnchor slug="saathi">{c.role.title}</HelpAnchor>
            </h2>
            <p className="mb-10 max-w-3xl text-gray-600">{c.role.lead}</p>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {c.role.items.map((item) => (
                <li
                  key={item.title}
                  className="rounded-lg border border-gray-100 bg-white p-5 shadow-sm"
                >
                  <Glyph name={item.icon} className="mb-3 h-6 w-6 text-indigo-700" />
                  <p className="mb-1 font-semibold">{item.title}</p>
                  <p className="text-sm text-gray-600">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </ViewportTracker>

      {/* ── Weekly engagement structure ─────────────────────────────────── */}
      <ViewportTracker sectionId="weekly" locale={locale}>
        <section id="weekly" className="border-b border-gray-100">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl">{c.weekly.title}</h2>
            <p className="mb-10 max-w-3xl text-gray-600">{c.weekly.lead}</p>
            <ol className="grid gap-6 sm:grid-cols-3">
              {c.weekly.sessions.map((session, idx) => (
                <li
                  key={session.title}
                  className="rounded-lg border border-gray-100 bg-white p-5 shadow-sm"
                >
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-indigo-100 font-mono text-sm font-semibold text-indigo-900">
                      {idx + 1}
                    </span>
                    <Glyph name={session.icon} className="h-6 w-6 text-indigo-700" />
                  </div>
                  <p className="mb-1 font-semibold">{session.title}</p>
                  <p className="text-sm text-gray-600">{session.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </ViewportTracker>

      {/* ── Mission areas ───────────────────────────────────────────────── */}
      <ViewportTracker sectionId="missions" locale={locale}>
        <section id="missions" className="border-b border-gray-100 bg-gray-50">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {c.missions.title}
            </h2>
            <p className="mb-10 max-w-3xl text-gray-600">{c.missions.lead}</p>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {c.missions.items.map((item) => (
                <li
                  key={item.title}
                  className="flex items-center gap-3 rounded-lg border border-gray-100 bg-white p-4 shadow-sm"
                >
                  <Glyph name={item.icon} className="h-5 w-5 flex-shrink-0 text-indigo-700" />
                  <p className="text-sm font-medium text-gray-900">{item.title}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </ViewportTracker>

      {/* ── Fellowship expectations ─────────────────────────────────────── */}
      <ViewportTracker sectionId="expectations" locale={locale}>
        <section id="expectations" className="border-b border-gray-100">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {c.expectations.title}
            </h2>
            <p className="mb-8 max-w-3xl text-gray-600">{c.expectations.lead}</p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {c.expectations.items.map((item) => (
                <li
                  key={item}
                  className="flex gap-3 rounded-md border border-gray-100 bg-white p-4 text-sm text-gray-700"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 flex-shrink-0 text-indigo-700"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </ViewportTracker>

      {/* ── What you take away ──────────────────────────────────────────── */}
      <ViewportTracker sectionId="completion" locale={locale}>
        <section id="completion" className="border-b border-gray-100 bg-gray-50">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {c.completion.title}
            </h2>
            <p className="mb-8 max-w-3xl text-gray-600">{c.completion.lead}</p>
            <div className="mb-8 grid gap-6 sm:grid-cols-2">
              {c.completion.outcomes.map((outcome) => (
                <div
                  key={outcome.title}
                  className="rounded-lg border border-indigo-100 bg-white p-6 shadow-sm"
                >
                  <Glyph name={outcome.icon} className="mb-3 h-7 w-7 text-indigo-700" />
                  <p className="mb-1 text-lg font-semibold">{outcome.title}</p>
                  <p className="text-sm text-gray-600">{outcome.body}</p>
                </div>
              ))}
            </div>
            <p className="mb-12 max-w-3xl text-sm font-medium text-indigo-900">
              {c.completion.growthNote}
            </p>

            <h3 className="mb-3 text-xl font-semibold">{c.completion.ladder.title}</h3>
            <p className="mb-6 max-w-3xl text-sm text-gray-600">{c.completion.ladder.lead}</p>
            <ol className="space-y-3">
              {c.completion.ladder.rungs.map((rung, idx) => (
                <li
                  key={rung}
                  className="flex gap-4 rounded-lg border border-gray-100 bg-white p-4"
                >
                  <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-indigo-100 font-mono text-sm font-semibold text-indigo-900">
                    {idx + 1}
                  </span>
                  <p className="text-sm text-gray-800">{rung}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </ViewportTracker>

      {/* ── Saathi Care ─────────────────────────────────────────────────── */}
      <ViewportTracker sectionId="care" locale={locale}>
        <section id="care" className="border-b border-gray-100 bg-amber-50/30">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="mb-3 flex items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
              <Heart className="h-6 w-6 text-amber-700" aria-hidden="true" />
              {c.care.title}
            </h2>
            <p className="max-w-3xl text-gray-700">{c.care.body}</p>
          </div>
        </section>
      </ViewportTracker>

      {/* ── For / Not for ───────────────────────────────────────────────── */}
      <ViewportTracker sectionId="forNotFor" locale={locale}>
        <section id="for-not-for" className="border-b border-gray-100">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="mb-10 text-2xl font-bold tracking-tight sm:text-3xl">
              {c.forNotFor.title}
            </h2>
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-lg border border-emerald-100 bg-emerald-50/30 p-6">
                <p className="mb-4 font-semibold text-emerald-900">{c.forNotFor.forTitle}</p>
                <ul className="space-y-2 text-sm text-gray-800">
                  {c.forNotFor.forItems.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="mt-0.5 text-emerald-700">+</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-rose-100 bg-rose-50/30 p-6">
                <p className="mb-4 font-semibold text-rose-900">{c.forNotFor.notForTitle}</p>
                <ul className="space-y-2 text-sm text-gray-800">
                  {c.forNotFor.notForItems.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="mt-0.5 text-rose-700">−</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      </ViewportTracker>

      {/* ── Selection ──────────────────────────────────────────────────── */}
      <ViewportTracker sectionId="selection" locale={locale}>
        <section id="selection" className="border-b border-gray-100 bg-gray-50">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {c.selection.title}
            </h2>
            <p className="mb-8 max-w-3xl text-gray-600">{c.selection.lead}</p>
            <ul className="mb-12 grid gap-3 sm:grid-cols-2">
              {c.selection.factors.map((factor) => (
                <li
                  key={factor}
                  className="flex gap-3 rounded-md border border-gray-100 bg-white p-4 text-sm text-gray-700"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 flex-shrink-0 text-indigo-700"
                    aria-hidden="true"
                  />
                  <span>{factor}</span>
                </li>
              ))}
            </ul>

            <h3 className="mb-6 text-xl font-semibold">{c.selection.processTitle}</h3>
            <ol className="mb-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {c.selection.stages.map((stage, idx) => (
                <li
                  key={stage.title}
                  className="rounded-lg border border-gray-100 bg-white p-5 shadow-sm"
                >
                  <p className="mb-2 font-mono text-xs uppercase tracking-wider text-indigo-700">
                    Stage {idx + 1}
                  </p>
                  <p className="mb-1 font-semibold">{stage.title}</p>
                  <p className="text-sm text-gray-600">{stage.body}</p>
                </li>
              ))}
            </ol>

            <div className="rounded-lg border border-gray-100 bg-white p-6">
              <p className="mb-2 font-semibold">{c.selection.pilotTitle}</p>
              <p className="mb-4 text-sm text-gray-600">{c.selection.pilotBody}</p>
              <ul className="flex flex-wrap gap-2">
                {c.selection.pilotLocalities.map((locality) => (
                  <li
                    key={locality}
                    className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-900"
                  >
                    {locality}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </ViewportTracker>

      {/* ── FAQ ─────────────────────────────────────────────────────────── */}
      <ViewportTracker sectionId="faq" locale={locale}>
        <section id="faq" className="border-b border-gray-100">
          <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="mb-10 text-2xl font-bold tracking-tight sm:text-3xl">{c.faq.title}</h2>
            <FaqAccordion locale={locale} items={c.faq.items} />
          </div>
        </section>
      </ViewportTracker>

      {/* ── Express Interest form ──────────────────────────────────────── */}
      <section id="express-interest" className="bg-indigo-900 text-white">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
              <Megaphone className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              {c.form.title}
            </p>
            <h2 className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl">{c.form.title}</h2>
            <p className="text-indigo-100">{c.form.lead}</p>
          </div>
          <ExpressInterestForm locale={locale} copy={c.form} />
        </div>
      </section>

      {/* ── Skip-the-EOI bridge to the formal application ─────────────── */}
      <section id="apply-bridge" className="border-t border-indigo-100 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-6 sm:p-8">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-indigo-700">
              {c.applyBridge.eyebrow}
            </p>
            <h2 className="mb-3 text-2xl font-bold tracking-tight text-indigo-950 sm:text-3xl">
              {c.applyBridge.title}
            </h2>
            <p className="mb-6 max-w-2xl text-sm leading-relaxed text-gray-700 sm:text-base">
              {c.applyBridge.body}
            </p>
            <Link
              href="/saathi/apply"
              data-cta="apply-bridge"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-indigo-900 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              {c.applyBridge.cta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <StickyApplyBar label={c.form.stickyCta} />
    </div>
  );
}
