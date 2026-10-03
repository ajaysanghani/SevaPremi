import type { Metadata } from 'next';
import Image from 'next/image';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Building2,
  CircleDollarSign,
  ClipboardList,
  HeartHandshake,
  Lightbulb,
  MapPin,
  Megaphone,
  Newspaper,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { buildGlossaryEntries, slugifyTerm, type HelpArticleSummary } from './help-content';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'help' });
  return {
    title: t('title'),
    description: t('metaDescription'),
    alternates: { canonical: `/${locale}/help` },
  };
}

const FLOW_STEPS = [
  { key: 'problem', href: '/help/problem', state: 'live' as const },
  { key: 'idea', href: '/help/idea', state: 'live' as const },
  { key: 'solution', href: '/help/solution', state: 'live' as const },
  { key: 'mission', href: '/help/glossary#term-mission-circle', state: 'comingSoon' as const },
  { key: 'stakeholders', href: '/help/stakeholder', state: 'live' as const },
  { key: 'impact', href: '/help/glossary#term-success-story', state: 'comingSoon' as const },
];

const PERSONA_GUIDES = [
  { key: 'citizen', icon: Users, href: '/help/start-citizen' },
  { key: 'activist', icon: HeartHandshake, href: '/help/start-activist' },
  { key: 'connector', icon: Megaphone, href: '/help/start-connector' },
  { key: 'changeleader', icon: ClipboardList, href: '/help/start-changeleader' },
  { key: 'expert', icon: BadgeCheck, href: '/help/start-expert' },
  { key: 'stakeholderRep', icon: Building2, href: '/help/start-stakeholder-rep' },
  { key: 'donor', icon: CircleDollarSign, href: '/help/start-donor' },
  { key: 'inspirationCurator', icon: Sparkles, href: '/help/start-inspiration-curator' },
  { key: 'researcher', icon: Newspaper, href: '/help/start-researcher' },
  { key: 'beneficiary', icon: ShieldCheck, href: '/help/start-beneficiary' },
];

const START_POINTS = [
  { key: 'understand', icon: Search, href: '/help/glossary' },
  { key: 'nearby', icon: MapPin, href: '/localities' },
  { key: 'action', icon: Lightbulb, href: '/help/problem' },
];

const FLOW_DOTS = ['problem', 'idea', 'template', 'mission', 'impact', 'story'] as const;

type Article = HelpArticleSummary & { persona_tags: string[] };

export default async function HelpPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'help' });

  const supabase = await createClient();
  const { data } = await supabase
    .from('help_articles')
    .select('slug, title, summary_md, persona_tags')
    .eq('locale', locale)
    .not('published_at', 'is', null)
    .lte('published_at', new Date().toISOString())
    .order('title');

  const articles: Article[] = data ?? [];
  const glossaryEntries = buildGlossaryEntries(articles, (key) => t(key));
  const availableTerms = glossaryEntries
    .filter((entry) => entry.stage === 'available')
    .slice(0, 12);

  return (
    <div className="bg-white">
      <section className="border-b border-gray-200 bg-slate-50">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-14">
          <div className="flex flex-col justify-center">
            <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-800">
              <BookOpen className="h-3.5 w-3.5" />
              {t('hero.eyebrow')}
            </div>
            <h1 className="max-w-3xl text-4xl font-bold leading-tight text-gray-950 sm:text-5xl">
              {t('hero.title')}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-gray-600">{t('hero.body')}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/help/glossary"
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-gray-950 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800"
              >
                {t('hero.browseGlossary')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/problems"
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:border-gray-400"
              >
                {t('hero.browseProblems')}
              </Link>
            </div>
          </div>

          <div className="relative min-h-72 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
            <Image
              src="/brand/sevapremi-mark.png"
              alt="SevaPremi mark"
              width={420}
              height={420}
              priority
              className="absolute -right-16 -top-16 h-64 w-64 opacity-10"
            />
            <div className="relative grid h-full content-between gap-6 p-6">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                  {t('hero.flowEyebrow')}
                </p>
                <p className="mt-2 text-2xl font-bold leading-snug text-gray-950">
                  {t('hero.flowTitle')}
                </p>
              </div>
              <div className="grid gap-2">
                {FLOW_DOTS.map((step, index) => (
                  <div key={step} className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-900">
                      {index + 1}
                    </span>
                    <span className="text-sm font-medium text-gray-800">
                      {t(`hero.flowSteps.${step}`)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {START_POINTS.map(({ key, icon: Icon, href }) => (
            <Link
              key={key}
              href={href}
              className="group rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-colors hover:border-emerald-300"
            >
              <Icon className="h-6 w-6 text-emerald-700" />
              <h2 className="mt-4 text-lg font-semibold text-gray-950">
                {t(`startPoints.${key}.title`)}
              </h2>
              <p className="mt-2 text-sm leading-6 text-gray-600">{t(`startPoints.${key}.body`)}</p>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 group-hover:text-emerald-900">
                {t(`startPoints.${key}.cta`)}
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-gray-200 bg-gray-50">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="mb-6 max-w-2xl">
            <h2 className="text-2xl font-bold text-gray-950">{t('flow.title')}</h2>
            <p className="mt-2 text-sm leading-6 text-gray-600">{t('flow.body')}</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {FLOW_STEPS.map((step) => (
              <Link
                key={step.key}
                href={step.href}
                className="group rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-colors hover:border-amber-300"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold text-gray-950">
                    {t(`flow.steps.${step.key}.term`)}
                  </h3>
                  <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                    {step.state === 'live' ? t('flow.stateLive') : t('flow.stateComingSoon')}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-gray-600">
                  {t(`flow.steps.${step.key}.body`)}
                </p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-amber-800 group-hover:text-amber-900">
                  {t('flow.learnMore')}
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-6 max-w-3xl">
          <h2 className="text-2xl font-bold text-gray-950">{t('personas.sectionTitle')}</h2>
          <p className="mt-2 text-sm leading-6 text-gray-600">{t('personas.sectionBody')}</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {PERSONA_GUIDES.map(({ key, icon: Icon, href }) => (
            <Link
              key={key}
              href={href}
              className="group rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-colors hover:border-sky-300"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-md bg-sky-50 text-sky-800">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="text-base font-semibold text-gray-950">
                  {t(`personas.items.${key}.label`)}
                </h3>
              </div>
              <p className="mt-4 text-sm font-medium text-gray-800">
                {t(`personas.items.${key}.first`)}
              </p>
              <p className="mt-2 text-sm leading-6 text-gray-600">
                {t(`personas.items.${key}.sees`)}
              </p>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-sky-800 group-hover:text-sky-900">
                {t('personas.openSurface')}
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-t border-gray-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-950">{t('glossarySection.title')}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">
                {t('glossarySection.body')}
              </p>
            </div>
            <Link
              href="/help/glossary"
              className="inline-flex min-h-11 items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:border-gray-400"
            >
              {t('glossarySection.viewAll')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {availableTerms.map((term) => (
              <Link
                key={term.label}
                href={
                  term.slug
                    ? `/help/${term.slug}`
                    : `/help/glossary#term-${slugifyTerm(term.label)}`
                }
                className="rounded-md border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-800 hover:border-emerald-300 hover:text-emerald-900"
              >
                {term.label}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
