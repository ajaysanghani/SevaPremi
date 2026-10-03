import { setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { CalendarCheck } from 'lucide-react';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { EmptyStateCoach } from '@sevapremi/ui';

export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'My RSVPs — SevaPremi',
  robots: { index: false, follow: false },
};

export default async function DashboardRsvpsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <section className="border-border bg-surface-raised rounded-2xl border p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-2">
        <CalendarCheck className="text-brand-600" size={20} aria-hidden="true" />
        <h2 className="text-ink text-xl font-semibold tracking-tight">My RSVPs</h2>
      </div>
      <p className="text-ink-muted mt-2 text-sm leading-relaxed">
        Sneh Milans you've RSVP'd to — upcoming meetups and past gatherings — will appear here.
      </p>
      <div className="mt-5">
        <EmptyStateCoach
          message="No RSVPs yet. Meeting neighbours in person is where trust — and momentum — begins."
          ctaLabel="Find a Sneh Milan near you"
          ctaHref={`/${locale}/sneh-milan`}
          ctaVariant="solid"
        />
      </div>
    </section>
  );
}
