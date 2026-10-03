import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import {
  AlertTriangle,
  BadgeCheck,
  ChevronRight,
  Gift,
  HandCoins,
  Heart,
  HeartHandshake,
  Lightbulb,
  type LucideIcon,
  MapPin,
  Megaphone,
  Star,
  UserCircle,
  Users,
} from 'lucide-react';
import { PERSONA_KEYS, type PersonaKey } from '@sevapremi/validators';
import { createClient, createPublicClient } from '@/lib/supabase/server';
import { Link } from '@/i18n/routing';
import { FacetEditorCard } from './_components/FacetEditorCard';
import { readTier } from '@/lib/meter/server';
import { TierSync } from '@/components/meter/TierSync';
import { DashboardActivityCard } from './_components/DashboardActivityCard';

export const personas = PERSONA_KEYS;

// Re-derive the metering tier hint if it's missing or older than 24h.
const TIER_STALE_MS = 24 * 60 * 60 * 1000;

const PANEL = 'rounded-2xl border border-border bg-surface-raised p-6 shadow-sm';

export const metadata: Metadata = {
  title: 'Dashboard — SevaPremi',
  description: 'What to do next, plus your points, invites, and contributions in one place.',
  robots: { index: false, follow: false },
};

type NextStep = { label: string; blurb: string; href: string; icon: LucideIcon };

// Everyone sees this first; persona steps are appended (deduped by href).
const BASE_STEP: NextStep = {
  label: 'Report a problem near you',
  blurb: 'Make a local issue visible to your community.',
  href: '/problems/new',
  icon: AlertTriangle,
};

const PERSONA_STEPS: { persona: PersonaKey; step: NextStep }[] = [
  {
    persona: 'leader',
    step: {
      label: 'Start or join a mission',
      blurb: 'Anchor a solution where you live.',
      href: '/missions',
      icon: HeartHandshake,
    },
  },
  {
    persona: 'expert',
    step: {
      label: 'Verify a solution blueprint',
      blurb: 'Lend your expertise to vetted plans.',
      href: '/solution-blueprints',
      icon: BadgeCheck,
    },
  },
  {
    persona: 'donor',
    step: {
      label: 'Fund a mission',
      blurb: 'Back the work you believe in.',
      href: '/funding',
      icon: HandCoins,
    },
  },
  {
    persona: 'connector',
    step: {
      label: 'Rally an Action Circle',
      blurb: 'Bring neighbours together to act.',
      href: '/action-circles',
      icon: Users,
    },
  },
  {
    persona: 'influencer',
    step: {
      label: 'Share an inspiration',
      blurb: 'Amplify an example that works.',
      href: '/inspiration',
      icon: Megaphone,
    },
  },
  {
    persona: 'innovator',
    step: {
      label: 'Draft a solution blueprint',
      blurb: 'Turn an idea into a reusable plan.',
      href: '/solution-blueprints',
      icon: Lightbulb,
    },
  },
];

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/login?next=/${locale}/dashboard`);
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('username, display_name, personas, primary_locality_id')
    .eq('id', user.id)
    .single();

  const username = (profile?.username as string | null) ?? '';
  const displayName = (profile?.display_name as string | null) ?? username;
  const personasArr = ((profile?.personas as string[] | null) ?? []) as PersonaKey[];

  // P3.13 Slice 6 — the viewer's opt-in facets (expert / innovator) for the cards.
  type FacetInit = {
    status: string;
    headline: string;
    summary_md: string;
    tags: string[];
    data: Record<string, unknown>;
  };
  const { data: facetRows } = await supabase
    .from('profile_facets')
    .select('facet_kind, status, headline, summary_md, tags, data')
    .eq('profile_id', user.id)
    .in('facet_kind', ['expert', 'innovator']);
  const facetByKind = new Map<string, FacetInit>();
  for (const f of (facetRows ?? []) as Array<Record<string, unknown>>) {
    facetByKind.set(f.facet_kind as string, {
      status: (f.status as string) ?? 'draft',
      headline: (f.headline as string) ?? '',
      summary_md: (f.summary_md as string) ?? '',
      tags: (f.tags as string[]) ?? [],
      data: (f.data as Record<string, unknown>) ?? {},
    });
  }

  // Primary locality (name only — for the greeting line).
  let localityName: string | null = null;
  if (profile?.primary_locality_id) {
    const pub = createPublicClient();
    const { data: loc } = await pub
      .from('localities')
      .select('name')
      .eq('id', profile.primary_locality_id as string)
      .maybeSingle();
    localityName = (loc?.name as string | null) ?? null;
  }

  // Persona-shaped next steps (deduped by destination).
  const steps: NextStep[] = [BASE_STEP];
  for (const { persona, step } of PERSONA_STEPS) {
    if (personasArr.includes(persona) && !steps.some((s) => s.href === step.href)) {
      steps.push(step);
    }
  }

  // Points balance (latest ledger entry).
  const { data: latestLedger } = await supabase
    .from('points_ledger')
    .select('balance_after')
    .eq('profile_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const pointsBalance = (latestLedger?.balance_after as number | null) ?? 0;

  // Referral stats.
  const { data: referrals } = await supabase
    .from('affiliate_referrals')
    .select('status')
    .eq('referrer_id', user.id);

  let invitesClicked = 0;
  let invitesJoined = 0;
  for (const row of referrals ?? []) {
    invitesClicked++;
    if (row.status === 'signed_up' || row.status === 'rewarded') invitesJoined++;
  }

  // Tier hint freshness — refresh once on a stale/missing cookie.
  const { ts: tierTs } = await readTier();
  const tierStale = tierTs === null || Date.now() - tierTs > TIER_STALE_MS;

  return (
    <div className="space-y-6">
      <TierSync force={tierStale} />

      {/* Greeting */}
      <section aria-labelledby="dash-welcome-heading" className={PANEL}>
        <h2 id="dash-welcome-heading" className="text-ink text-xl font-semibold tracking-tight">
          Welcome back, {displayName}
        </h2>
        {localityName ? (
          <p className="text-ink-muted mt-1 flex items-center gap-1.5 text-sm">
            <MapPin size={14} aria-hidden="true" /> Based in {localityName}
          </p>
        ) : (
          <p className="text-ink-muted mt-1 text-sm">
            <Link
              href={`/u/${username}/edit` as never}
              className="text-brand-700 font-medium hover:underline"
            >
              Add your location
            </Link>{' '}
            to see problems and missions near you.
          </p>
        )}
        {username && (
          <Link
            href={`/u/${username}` as never}
            className="text-brand-700 hover:text-brand-800 mt-3 inline-flex items-center gap-1.5 text-sm font-medium"
          >
            <UserCircle size={15} aria-hidden="true" />
            View your public profile
          </Link>
        )}
      </section>

      {/* ACT — your next step */}
      <section aria-labelledby="dash-next-heading">
        <h3
          id="dash-next-heading"
          className="text-ink-muted mb-3 text-xs font-semibold uppercase tracking-wider"
        >
          Your next step
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <Link
                key={`${s.href}:${s.label}`}
                href={s.href as never}
                className="border-border bg-surface-raised hover:border-brand-300 group flex items-start gap-3 rounded-2xl border p-4 shadow-sm transition"
              >
                <span className="bg-brand-50 text-brand-700 mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-ink flex items-center gap-1 font-semibold">
                    {s.label}
                    <ChevronRight
                      size={15}
                      className="text-ink-muted transition group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-ink-muted mt-0.5 block text-sm">{s.blurb}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* SHOWCASE — opt-in marketplace facets (P3.13 Slice 6) */}
      <section aria-labelledby="dash-facets-heading">
        <h3
          id="dash-facets-heading"
          className="text-ink-muted mb-3 text-xs font-semibold uppercase tracking-wider"
        >
          Showcase your expertise on the Solution Marketplace
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <FacetEditorCard
            targetProfileId={user.id}
            locale={locale}
            facetKind="expert"
            initial={facetByKind.get('expert') ?? null}
          />
          <FacetEditorCard
            targetProfileId={user.id}
            locale={locale}
            facetKind="innovator"
            initial={facetByKind.get('innovator') ?? null}
          />
        </div>
      </section>

      {/* IMPACT */}
      <section aria-labelledby="dash-impact-heading">
        <h3
          id="dash-impact-heading"
          className="text-ink-muted mb-3 text-xs font-semibold uppercase tracking-wider"
        >
          Your impact
        </h3>

        <div className="grid gap-5 sm:grid-cols-2">
          {/* SevaPoints */}
          <div className={PANEL}>
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-ink-muted text-xs font-semibold uppercase tracking-wider">
                  SevaPoints
                </h4>
                <p className="text-ink mt-2 text-3xl font-bold">
                  {pointsBalance.toLocaleString('en-IN')}
                </p>
              </div>
              <Star size={22} className="text-brand-400 mt-0.5 shrink-0" aria-hidden="true" />
            </div>
            <p className="text-ink-muted mt-2 text-xs">
              Recognition for inviting friends and completing actions.
            </p>
          </div>

          {/* Invite & Earn → dedicated surface */}
          <Link
            href={'/dashboard/invite' as never}
            className={`${PANEL} hover:border-brand-300 group block transition`}
          >
            <div className="flex items-start justify-between">
              <h4 className="text-ink-muted text-xs font-semibold uppercase tracking-wider">
                Invite &amp; Earn
              </h4>
              <Gift size={20} className="text-brand-400 shrink-0" aria-hidden="true" />
            </div>
            <div className="text-ink mt-3 flex gap-6 text-sm">
              <div>
                <p className="text-2xl font-bold">{invitesJoined}</p>
                <p className="text-ink-muted text-xs">joined</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{invitesClicked}</p>
                <p className="text-ink-muted text-xs">link opens</p>
              </div>
            </div>
            <span className="text-brand-700 mt-3 inline-flex items-center gap-1 text-xs font-medium">
              Open Invite &amp; Earn
              <ChevronRight
                size={13}
                className="transition group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </Link>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {/* Contributions */}
          <Link
            href={'/dashboard/contributions' as never}
            className={`${PANEL} hover:border-brand-300 group block transition`}
          >
            <div className="flex items-start justify-between">
              <h4 className="text-ink-muted text-xs font-semibold uppercase tracking-wider">
                Your contributions
              </h4>
              <Heart size={20} className="text-brand-400 shrink-0" aria-hidden="true" />
            </div>
            <p className="text-ink-muted mt-3 text-sm">
              Problems, ideas, and stories you've shared.
            </p>
            <span className="text-brand-700 mt-3 inline-flex items-center gap-1 text-xs font-medium">
              View contributions
              <ChevronRight
                size={13}
                className="transition group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </Link>

          {/* Today's activity (existing meter card) */}
          <DashboardActivityCard />
        </div>
      </section>
    </div>
  );
}
