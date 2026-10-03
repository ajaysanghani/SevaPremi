import type { ComponentType } from 'react';
import { ArrowRight, Copy, HandHeart, Handshake, Megaphone, Rocket, Users } from 'lucide-react';
import { TrackedHomeLink } from './TrackedHomeLink';

type IconType = ComponentType<{ className?: string }>;
type Way = { key: string; label: string; meta: string; href: string; Icon: IconType };

// Verb-first entry points, ordered lightest-commitment first. Each card fires
// home_participate_card_click { card } via TrackedHomeLink.
const WAYS: Way[] = [
  { key: 'report-problem', label: 'Report a problem', meta: '5 minutes', href: '/problems', Icon: Megaphone }, // prettier-ignore
  { key: 'adopt-blueprint', label: 'Adopt a blueprint', meta: 'for your locality', href: '/solution-marketplace', Icon: Copy }, // prettier-ignore
  { key: 'join-circle', label: 'Join an Action Circle', meta: 'a few hours a week', href: '/action-circles', Icon: Users }, // prettier-ignore
  { key: 'become-fellow', label: 'Become a SevaSaathi Fellow', meta: 'a season of service', href: '/saathi', Icon: HandHeart }, // prettier-ignore
  { key: 'start-hub', label: 'Start a CoCreation Hub', meta: 'your campus or company', href: '/cocreation-hub', Icon: Rocket }, // prettier-ignore
  { key: 'partner', label: 'Partner as an NGO or expert', meta: 'ongoing', href: '/stakeholders', Icon: Handshake }, // prettier-ignore
];

// "Here's what YOU can do" — the participation grid (P4.7 slice C1). Sits after
// the Solvers rail so the page moves from who solves → how you join in.
export function WaysToParticipate({ locale }: { locale: string }) {
  return (
    <section aria-labelledby="home-participate" className="bg-surface-sunken">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="mb-6 text-center">
          <p className="text-terracotta-700 text-xs font-semibold uppercase tracking-[0.14em]">
            Your way in
          </p>
          <h2
            id="home-participate"
            className="font-display text-ink mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
          >
            Ways to participate
          </h2>
          <p className="text-ink-muted mx-auto mt-2 max-w-xl text-sm">
            Every problem needs many hands. Pick the one that fits the time you have.
          </p>
        </div>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" role="list">
          {WAYS.map((w) => (
            <li key={w.key}>
              <TrackedHomeLink
                href={w.href}
                event="home_participate_card_click"
                ctaId={w.key}
                card={w.key}
                locale={locale}
                className="group flex h-full items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 transition hover:border-[rgb(var(--brand-300))] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
              >
                <span
                  className="bg-surface-sunken grid size-11 shrink-0 place-items-center rounded-full text-[rgb(var(--brand-600))]"
                  aria-hidden="true"
                >
                  <w.Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="text-ink block text-sm font-semibold">{w.label}</span>
                  <span className="text-ink-muted block text-xs">{w.meta}</span>
                </span>
                <ArrowRight
                  className="text-ink-muted ml-auto h-4 w-4 shrink-0 opacity-0 transition group-hover:opacity-100"
                  aria-hidden="true"
                />
              </TrackedHomeLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
