import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { HelpAnchor, SectionHeader } from '@sevapremi/ui';
import { getUpcomingPublicEvents } from '@/lib/events/get-public-events';
import { getCircleFormats } from '@/lib/circle-formats/get-formats';
import { FormatWall } from '@/components/circle-formats/format-wall';
import { EventsDiscovery } from './_components/EventsDiscovery';
import { SampleStories } from './_components/SampleStories';
import { SectionCrossLinks } from '@/components/section-cross-links';

// Persona-aware UX (hard rule 11): events serve people who go (citizen),
// rally neighbours (connector), join causes (activist), or are the people
// the meetup is for (beneficiary).
export const personas = ['citizen', 'connector', 'activist', 'beneficiary'] as const;

// Real DB-backed list. unstable_cache inside getUpcomingPublicEvents
// keeps the per-request work cheap; the client filters in memory after that.
export const revalidate = 120;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'events.meta' });
  const canonical = `/${locale}/sneh-milan`;
  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical,
      languages: { 'en-IN': '/en/sneh-milan' },
    },
    openGraph: {
      title: t('ogTitle'),
      description: t('ogDescription'),
      url: canonical,
      type: 'website',
    },
  };
}

export default async function EventsIndexPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('events');

  const [events, formats] = await Promise.all([
    getUpcomingPublicEvents(),
    getCircleFormats('sevamilan'),
  ]);

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: t('meta.ogTitle'),
    itemListElement: events.map((ev, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: ev.title,
      url: `${baseUrl}/${locale}/sneh-milan/${ev.slug}`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-7xl px-6 py-10">
        {/* ── Hero ── */}
        <header className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--brand-600))]">
            {t('eyebrow')}
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{t('title')}</h1>
          <p className="mt-2 text-base text-[rgb(var(--muted-foreground))]">{t('tagline')}</p>
          <p className="mt-4 max-w-prose text-sm text-[rgb(var(--muted-foreground))]">
            <HelpAnchor slug="event">{t('intro')}</HelpAnchor>
          </p>
        </header>

        {/* ── Discovery (client) ── */}
        <EventsDiscovery events={events} locale={locale} />

        {/* ── Formats wall ("one format, many places") ── */}
        <section className="mt-14" aria-labelledby="milan-formats-heading">
          <SectionHeader
            headingId="milan-formats-heading"
            title="Circles by format"
            subtitle="Pick a format to see where it runs across India — nearest first."
          />
          <FormatWall formats={formats} basePath="/sneh-milan/formats" locale={locale} />
        </section>

        {/* ── Sample stories (illustrative until Stories ships) ── */}
        <SampleStories locale={locale} />

        <SectionCrossLinks current="milan" />

        <p className="mt-10 max-w-prose rounded-lg bg-[rgb(var(--muted))] p-4 text-sm text-[rgb(var(--muted-foreground))]">
          {t('footerPrompt')}
        </p>
      </div>
    </>
  );
}
