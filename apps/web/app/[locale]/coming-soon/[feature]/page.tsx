import type { Metadata } from 'next';
import { alternatesFor } from '@/lib/seo/canonical';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { ComingSoon } from '@/components/coming-soon';
import { COMING_SOON_FEATURES } from '@/lib/coming-soon';

// Generic stub reachable from any nav bucket — every persona may land here.
export const personas = PERSONA_KEYS;

/**
 * Generic coming-soon page for every nav entry whose route hasn't shipped.
 * Used so non-existent destinations capture an email instead of 404'ing.
 *
 * Each `feature` slug maps to a pair of i18n keys (`<feature>.title` +
 * `<feature>.comingSoon`) and a waitlist topic. Add a row here whenever
 * `apps/web/lib/nav/registry.ts` introduces a new `/coming-soon/<slug>`.
 */
const FEATURES: Record<string, { titleKey: string; bodyKey: string; topic: string }> = {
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
  const title = COMING_SOON_FEATURES[feature];
  return {
    ...(title ? { title: `${title} — coming soon` } : {}),
    alternates: alternatesFor(locale, `/coming-soon/${feature}`),
    robots: { index: false, follow: true },
  };
}

export function generateStaticParams() {
  return [...Object.keys(FEATURES), ...Object.keys(COMING_SOON_FEATURES)].map((feature) => ({
    feature,
  }));
}

export default async function ComingSoonFeaturePage({
  params,
}: {
  params: Promise<{ locale: string; feature: string }>;
}) {
  const { locale, feature } = await params;
  setRequestLocale(locale);

  const liteTitle = COMING_SOON_FEATURES[feature];
  if (liteTitle) {
    return (
      <ComingSoon
        title={liteTitle}
        body="This part of SevaPremi is not open yet. Tell us you are interested and we will message you when it launches."
        waitlistTopic={feature}
      />
    );
  }

  const config = FEATURES[feature];
  if (!config) notFound();

  return (
    <ComingSoon titleKey={config.titleKey} bodyKey={config.bodyKey} waitlistTopic={config.topic} />
  );
}
