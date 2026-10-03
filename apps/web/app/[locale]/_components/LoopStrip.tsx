import { getTranslations } from 'next-intl/server';
import { ArrowRight, BookOpen, Lightbulb, Sparkles, Users } from 'lucide-react';
import { Link } from '@/i18n/routing';

// P4 refocus (03 Jul 2026): Samaj Vikas/Sneh Milan are parked with no new dev —
// these beats now route only to in-focus modules (Problems / Solution
// Marketplace / Action Circles / Stories). See .claude/plans/p4.0-core-loop-refocus.md.
const BEATS = [
  { key: 'problems', href: '/problems', Icon: Lightbulb },
  { key: 'solutions', href: '/solution-marketplace', Icon: Sparkles },
  { key: 'circles', href: '/action-circles', Icon: Users },
  { key: 'stories', href: '/stories', Icon: BookOpen },
] as const;

/**
 * The four-beat loop as one navigation strip (replaces the old stage cards).
 * Icon + short label + arrow per beat: one line on desktop, 2×2 at 360px.
 * Inter `subhead`, ink; icons ink-muted; no per-beat colour (§5.1).
 */
export async function LoopStrip({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'homeV3.loop' });

  return (
    <section aria-label={t('aria')} className="border-border bg-surface border-b">
      <nav className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-1 px-4 py-4 sm:px-6 lg:flex lg:items-center lg:justify-between lg:px-8">
        {BEATS.map(({ key, href, Icon }) => (
          <Link
            key={key}
            href={href as never}
            className="text-subhead text-ink hover:text-brand-700 group flex min-h-[44px] items-center gap-2 font-semibold transition-colors"
          >
            <Icon className="text-ink-muted h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t(key)}</span>
            <ArrowRight
              className="text-ink-muted group-hover:text-brand-700 h-4 w-4 shrink-0 transition-colors"
              aria-hidden="true"
            />
          </Link>
        ))}
      </nav>
    </section>
  );
}
