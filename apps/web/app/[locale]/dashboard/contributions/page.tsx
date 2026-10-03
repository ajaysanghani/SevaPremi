import { setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { Heart } from 'lucide-react';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { EmptyStateCoach } from '@sevapremi/ui';
import { createClient } from '@/lib/supabase/server';
import {
  formatRupees,
  getOwnerContributionStats,
  getPublicContributionStats,
  hasAnyPublicContribution,
} from '@/lib/profile/contribution-stats';

export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'My Contributions — SevaPremi',
  robots: { index: false, follow: false },
};

function StatTile({
  value,
  label,
  ownerOnly = false,
}: {
  value: string;
  label: string;
  ownerOnly?: boolean;
}) {
  return (
    <div className="bg-surface-sunken rounded-xl px-4 py-3">
      <p className="text-brand-700 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
      <p className="text-ink-muted text-xs leading-snug">{label}</p>
      {ownerOnly && (
        <p className="text-terracotta-700 mt-1 text-[10.5px] font-semibold uppercase tracking-wide">
          Only you can see this
        </p>
      )}
    </div>
  );
}

export default async function DashboardContributionsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [ownerStats, publicStats] = user
    ? await Promise.all([
        getOwnerContributionStats(supabase, user.id),
        getPublicContributionStats(supabase, user.id),
      ])
    : [null, null];

  const hasAnything =
    ownerStats !== null &&
    publicStats !== null &&
    (hasAnyPublicContribution(publicStats) ||
      ownerStats.sevaHoursVerified > 0 ||
      ownerStats.causesSupported > 0);

  return (
    <section className="border-border bg-surface-raised rounded-2xl border p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-2">
        <Heart className="text-brand-600" size={20} aria-hidden="true" />
        <h2 className="text-ink text-xl font-semibold tracking-tight">My Contributions</h2>
      </div>

      {!hasAnything ? (
        <>
          <p className="text-ink-muted mt-2 text-sm leading-relaxed">
            Problems you've reported, ideas you've shared, and solution blueprints you've authored
            will gather here.
          </p>
          <div className="mt-5">
            <EmptyStateCoach
              message="You haven't contributed yet. The fastest way to start is to make a local problem visible."
              ctaLabel="Report a problem near you"
              ctaHref={`/${locale}/problems/new`}
              ctaVariant="solid"
            />
          </div>
        </>
      ) : (
        <>
          <p className="text-ink-muted mt-2 text-sm leading-relaxed">
            Your seva across SevaPremi. Public counts also appear on your profile; hours and
            donation amounts stay private to you.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <StatTile
              value={ownerStats.sevaHoursVerified.toLocaleString('en-IN')}
              label="verified seva hours"
              ownerOnly
            />
            <StatTile
              value={ownerStats.causesSupported.toLocaleString('en-IN')}
              label="causes supported"
              ownerOnly
            />
            <StatTile value={formatRupees(ownerStats.donatedPaise)} label="donated" ownerOnly />
            <StatTile
              value={publicStats.problemsReported.toLocaleString('en-IN')}
              label="problems reported"
            />
            <StatTile
              value={publicStats.ideasShared.toLocaleString('en-IN')}
              label="ideas shared"
            />
            <StatTile
              value={publicStats.blueprintsAuthored.toLocaleString('en-IN')}
              label="blueprints authored"
            />
            <StatTile
              value={publicStats.storiesTold.toLocaleString('en-IN')}
              label="stories told"
            />
            <StatTile
              value={publicStats.circlesJoined.toLocaleString('en-IN')}
              label="circles joined"
            />
          </div>
        </>
      )}
    </section>
  );
}
