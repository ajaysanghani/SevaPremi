import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { notFound, permanentRedirect } from 'next/navigation';
import { Users } from 'lucide-react';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { ComingSoon } from '@/components/coming-soon';
import { JsonLd } from '@/components/json-ld';
import { WaitlistLinks } from '@/components/waitlist-links';
import { CONCEPT_FEATURES, PERSONA_LABELS, featureByKey, type Feature } from '@/lib/features';
import { alternatesFor, canonicalUrl } from '@/lib/seo/canonical';
import { pageMetadata } from '@/lib/seo/page';

// Generic stub reachable from any nav bucket — every persona may land here.
export const personas = PERSONA_KEYS;

/**
 * Concept pages for the dynamic features in lib/features.ts (indexed), plus a
 * few older noindex placeholders keyed to i18n copy below.
 */

const LEGACY_PLACEHOLDERS: Record<string, { titleKey: string; bodyKey: string; topic: string }> = {
  'idea-new': {
    titleKey: 'comingSoon.ideaNew.title',
    bodyKey: 'comingSoon.ideaNew.body',
    topic: 'idea-new',
  },
  'template-new': {
    titleKey: 'comingSoon.templateNew.title',
    bodyKey: 'comingSoon.templateNew.body',
    topic: 'template-new',
  },
  polls: {
    titleKey: 'comingSoon.polls.title',
    bodyKey: 'comingSoon.polls.body',
    topic: 'polls',
  },
  'event-new': {
    titleKey: 'comingSoon.eventNew.title',
    bodyKey: 'comingSoon.eventNew.body',
    topic: 'event-new',
  },
  // 'learn-and-grow', 'seva-yatra' and 'swa-vikas'
  // each live at their own static routes
  // (app/[locale]/coming-soon/<slug>/page.tsx) so Next picks the
  // taxonomy/catalog-rich page instead of this generic stub. Keep those
  // slugs out of FEATURES to avoid a duplicate static-params build.
  'amplify-queue': {
    titleKey: 'comingSoon.amplifyQueue.title',
    bodyKey: 'comingSoon.amplifyQueue.body',
    topic: 'amplify-queue',
  },
  impact: {
    titleKey: 'comingSoon.impact.title',
    bodyKey: 'comingSoon.impact.body',
    topic: 'impact',
  },
  'my-contributions': {
    titleKey: 'comingSoon.myContributions.title',
    bodyKey: 'comingSoon.myContributions.body',
    topic: 'my-contributions',
  },
  schemes: {
    titleKey: 'comingSoon.schemes.title',
    bodyKey: 'comingSoon.schemes.body',
    topic: 'schemes',
  },
  'validate-queue': {
    titleKey: 'comingSoon.validateQueue.title',
    bodyKey: 'comingSoon.validateQueue.body',
    topic: 'validate-queue',
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; feature: string }>;
}): Promise<Metadata> {
  const { locale, feature } = await params;
  const concept = featureByKey(feature);
  if (concept) {
    return pageMetadata({
      locale,
      path: `/coming-soon/${feature}`,
      title: `${concept.title} — coming soon`,
      description: concept.summary,
    });
  }
  return {
    alternates: alternatesFor(locale, `/coming-soon/${feature}`),
    robots: { index: false, follow: true },
  };
}

export function generateStaticParams() {
  return [...Object.keys(LEGACY_PLACEHOLDERS), ...CONCEPT_FEATURES.map((f) => f.key)].map(
    (feature) => ({ feature }),
  );
}

export default async function ComingSoonFeaturePage({
  params,
}: {
  params: Promise<{ locale: string; feature: string }>;
}) {
  const { locale, feature } = await params;
  setRequestLocale(locale);

  const concept = featureByKey(feature);
  if (concept?.status === 'live') {
    permanentRedirect(concept.oldRoutes[0]!.replace(/\/:path\*$/, '') as never);
  }
  if (concept) return <ConceptPage feature={concept} locale={locale} />;

  const config = LEGACY_PLACEHOLDERS[feature];
  if (!config) notFound();

  return (
    <ComingSoon titleKey={config.titleKey} bodyKey={config.bodyKey} waitlistTopic={config.topic} />
  );
}

function ConceptPage({ feature, locale }: { feature: Feature; locale: string }) {
  const path = `/coming-soon/${feature.key}`;
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-20">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: `${feature.title} — coming soon`,
          description: feature.summary,
          url: canonicalUrl(locale, path),
          isPartOf: { '@type': 'WebSite', name: 'SevaPremi', url: canonicalUrl(locale, '/') },
          audience: feature.personas.map((p) => ({ '@type': 'Audience', audienceType: PERSONA_LABELS[p] })),
        }}
      />
      <p className="bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-100 inline-flex rounded-full px-3 py-1 text-xs font-medium uppercase tracking-widest">
        Coming soon
      </p>
      <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">{feature.title}</h1>

      <section aria-labelledby="what-heading" className="mt-8">
        <h2 id="what-heading" className="text-lg font-semibold">
          What it is
        </h2>
        <p className="mt-2 leading-relaxed text-[rgb(var(--muted-foreground))]">{feature.summary}</p>
      </section>

      <section aria-labelledby="who-heading" className="mt-8">
        <h2 id="who-heading" className="text-lg font-semibold">
          Who it is for
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {feature.personas.map((p) => (
            <li
              key={p}
              className="inline-flex items-center gap-1.5 rounded-full border border-[rgb(var(--border))] px-3 py-1 text-sm"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {PERSONA_LABELS[p]}
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="notify-heading"
        className="mt-10 rounded-2xl border border-[rgb(var(--border))] px-6 py-8 text-center"
      >
        <h2 id="notify-heading" className="text-xl font-semibold">
          Tell me when it opens
        </h2>
        <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
          This part of SevaPremi is not open yet. Send us a message and we will tell you when it
          launches.
        </p>
        <div className="mt-6">
          <WaitlistLinks topic={feature.key} label={feature.title} />
        </div>
      </section>

      <p className="mt-10 text-center text-sm">
        <Link href="/explore" className="font-medium underline underline-offset-4">
          See what is live on SevaPremi
        </Link>
      </p>
    </main>
  );
}
