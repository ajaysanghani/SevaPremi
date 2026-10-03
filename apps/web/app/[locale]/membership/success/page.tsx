import { setRequestLocale } from 'next-intl/server';
import { CheckCircle2 } from 'lucide-react';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { TierSync } from '@/components/meter/TierSync';

export const personas = PERSONA_KEYS;

export default async function MembershipSuccessPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
      {/* Just upgraded → re-derive the tier hint so metering lifts immediately. */}
      <TierSync force />
      <CheckCircle2 size={56} className="mx-auto text-emerald-500" aria-hidden="true" />
      <h1 className="mt-6 text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
        Welcome to SevaPremi!
      </h1>
      <p className="mt-3 text-base text-[rgb(var(--muted-foreground))]">
        Your membership is active. You can now create Action Circles, join Local Circles, and invite
        friends to earn SevaPoints.
      </p>
      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <Link
          href="/action-circles"
          className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] items-center rounded-full px-6 py-2.5 text-sm font-semibold text-white"
        >
          Explore Action Circles
        </Link>
        <Link
          href="/local-circles"
          className="inline-flex min-h-[44px] items-center rounded-full border border-[rgb(var(--border))] px-6 py-2.5 text-sm font-medium hover:bg-[rgb(var(--muted))]"
        >
          Find Local Circles
        </Link>
      </div>
    </div>
  );
}
