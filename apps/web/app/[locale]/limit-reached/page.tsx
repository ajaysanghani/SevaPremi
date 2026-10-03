import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Sparkles, Hand, ArrowRight } from 'lucide-react';
import { PERSONA_KEYS, type MeterPageClass } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { readMeterState, readTier } from '@/lib/meter/server';
import { PAGE_CLASS_LABEL } from '@/lib/meter/config';
import { MeterNudge } from '@/components/meter/MeterNudge';

// Serves every viewer who hits a limit — the nudge differs by tier, not persona.
export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: "You've explored a lot today — SevaPremi",
  // SEO hard rule 4: the wall must never be indexed.
  robots: { index: false, follow: false },
};

const TIER_COPY = {
  guest: {
    headline: "You've explored a lot today",
    body: 'Free browsing resets at midnight. Create a free account to keep going — and to report problems, follow places you care about, and back the people solving them.',
    ctaHref: '/join',
    ctaLabel: 'Create a free account',
    footnote: "Already have an account? Sign in and you'll get more room straight away.",
  },
  registered: {
    headline: 'That was a good deep-dive',
    body: "You've hit today's free browsing limit. SevaPremi members get 5× the room — ₹365 a year — and it keeps the platform independent and ad-free.",
    ctaHref: '/membership',
    ctaLabel: 'Become a member · ₹365/year',
    footnote: 'Or come back after midnight — your free pages reset every day.',
  },
  paid: {
    headline: 'You have been busy today',
    body: "You've reached today's generous member limit — rare company! Take a breather; everything resets at midnight. Maybe now's the moment to start solving, not just scrolling.",
    ctaHref: undefined,
    ctaLabel: undefined,
    footnote: undefined,
  },
} as const;

export default async function LimitReachedPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ c?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { c } = await searchParams;

  const { tier } = await readTier();
  const state = await readMeterState();
  const copy = TIER_COPY[tier];

  const triggeredClass = (c ?? null) as MeterPageClass | null;

  const tally = (Object.entries(state.c) as [MeterPageClass, number][])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);

  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="rounded-3xl border border-[rgb(var(--border))] bg-white p-7 text-center shadow-sm sm:p-10">
        <span className="bg-brand-50 text-brand-700 mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl">
          {tier === 'paid' ? (
            <Hand size={26} aria-hidden="true" />
          ) : (
            <Sparkles size={26} aria-hidden="true" />
          )}
        </span>

        <h1 className="mt-5 text-2xl font-bold tracking-tight text-gray-900">{copy.headline}</h1>
        <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-[rgb(var(--muted-foreground))]">
          {copy.body}
        </p>

        {/* Today's tally */}
        <div className="mt-6 rounded-2xl bg-gray-50 px-5 py-4 text-left">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            Today you opened {state.t} page{state.t === 1 ? '' : 's'}
          </p>
          <ul className="mt-2 space-y-1">
            {tally.map(([cls, n]) => (
              <li
                key={cls}
                className={`flex items-center justify-between text-sm ${
                  cls === triggeredClass ? 'font-semibold text-gray-900' : 'text-gray-700'
                }`}
              >
                <span className="capitalize">{PAGE_CLASS_LABEL[cls]}</span>
                <span className="tabular-nums">{n}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* CTA */}
        {copy.ctaHref && copy.ctaLabel && (
          <div className="mt-7">
            <MeterNudge
              tier={tier}
              pageClass={triggeredClass}
              ctaHref={copy.ctaHref}
              ctaLabel={copy.ctaLabel}
            />
          </div>
        )}
        {/* Paid tier: fire the analytics event but render no CTA. */}
        {!copy.ctaHref && <MeterNudge tier={tier} pageClass={triggeredClass} />}

        {copy.footnote && (
          <p className="mt-4 text-xs text-[rgb(var(--muted-foreground))]">{copy.footnote}</p>
        )}

        {/* Always-available "start solving" exit. */}
        <div className="mt-6 border-t border-[rgb(var(--border))] pt-5">
          <Link
            href={'/problems/new' as never}
            className="text-brand-700 hover:text-brand-800 inline-flex items-center gap-1.5 text-sm font-medium"
          >
            Report a problem instead
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
