import { setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { Award } from 'lucide-react';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { EmptyStateCoach } from '@sevapremi/ui';

export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Endorsements — SevaPremi',
  robots: { index: false, follow: false },
};

export default async function DashboardEndorsementsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <section className="border-border bg-surface-raised rounded-2xl border p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-2">
        <Award className="text-brand-600" size={20} aria-hidden="true" />
        <h2 className="text-ink text-xl font-semibold tracking-tight">Endorsements</h2>
      </div>
      <p className="text-ink-muted mt-2 text-sm leading-relaxed">
        Endorsements you've granted to problems, missions, and ideas — your weighted,
        evidence-backed signals — will appear here.
      </p>
      <div className="mt-5">
        <EmptyStateCoach
          message="You haven't endorsed anything yet. Endorsing a verified problem helps the right work rise to the top."
          ctaLabel="Browse problems"
          ctaHref={`/${locale}/problems`}
          ctaVariant="solid"
        />
      </div>
    </section>
  );
}
