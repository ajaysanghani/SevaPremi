import { setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { Target } from 'lucide-react';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { EmptyStateCoach } from '@sevapremi/ui';

export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Action Circles — SevaPremi',
  robots: { index: false, follow: false },
};

export default async function DashboardCirclesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <section className="border-border bg-surface-raised rounded-2xl border p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-2">
        <Target className="text-brand-600" size={20} aria-hidden="true" />
        <h2 className="text-ink text-xl font-semibold tracking-tight">Action Circles</h2>
      </div>
      <p className="text-ink-muted mt-2 text-sm leading-relaxed">
        Action Circles you've joined, led, or supported will appear here once you start
        participating.
      </p>
      <div className="mt-5">
        <EmptyStateCoach
          message="You haven't joined an Action Circle yet. Find one forming near you and lend a hand."
          ctaLabel="Explore Action Circles"
          ctaHref={`/${locale}/action-circles`}
          ctaVariant="solid"
        />
      </div>
    </section>
  );
}
