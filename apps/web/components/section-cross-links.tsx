// Footer cross-links surfacing the Sneh Milan → Solution Blueprint →
// Action Circle relationship triangle. Rendered at the bottom of each
// of those three index pages so newcomers see how the pieces hook
// together without a full hero explainer.
//
// Reference: docs/architecture-three-layer.md — Action Circles anchor
// to a Solution Blueprint; Solution Blueprints are reusable blueprints;
// Sneh Milans are open neighbourhood gatherings that feed people into
// the other two.

import { Link } from '@/i18n/routing';
import { CalendarDays, FileText, Users } from 'lucide-react';

type CurrentSurface = 'milan' | 'template' | 'circle';

type Node = {
  key: CurrentSurface;
  href: string;
  title: string;
  blurb: string;
  Icon: typeof CalendarDays;
};

const NODES: ReadonlyArray<Node> = [
  {
    key: 'milan',
    href: '/sneh-milan',
    title: 'Sneh Milan',
    blurb: 'Open neighbourhood meetups that turn neighbours into circles.',
    Icon: CalendarDays,
  },
  {
    key: 'template',
    href: '/solution-blueprints',
    title: 'Solution Blueprint',
    blurb: 'Reusable, verified blueprints any locality can adopt.',
    Icon: FileText,
  },
  {
    key: 'circle',
    href: '/action-circles',
    title: 'Action Circle',
    blurb: 'A team running a Solution Blueprint in one locality, with subprojects.',
    Icon: Users,
  },
];

/** Renders the three-node cross-link strip. `current` highlights which
 *  surface the viewer is already on and renders that node as a non-link
 *  caption. */
export function SectionCrossLinks({ current }: { current: CurrentSurface }) {
  return (
    <section
      aria-label="Related sections"
      className="mt-12 rounded-2xl border border-dashed border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5 sm:p-6"
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
        How these connect
      </p>
      <p className="mt-1 max-w-prose text-sm text-[rgb(var(--muted-foreground))]">
        Sneh Milans bring neighbours together; the missions they seed adopt a verified Solution
        Template and run as Action Circles with subprojects.
      </p>
      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {NODES.map(({ key, href, title, blurb, Icon }) => {
          const isCurrent = key === current;
          const body = (
            <div
              className={[
                'flex h-full flex-col rounded-xl border bg-white p-4',
                isCurrent
                  ? 'border-emerald-200 bg-emerald-50/40'
                  : 'border-[rgb(var(--border))] hover:border-emerald-300 hover:bg-emerald-50/30',
              ].join(' ')}
            >
              <div className="flex items-center gap-2">
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"
                  aria-hidden="true"
                >
                  <Icon className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
                {isCurrent && (
                  <span className="ml-auto rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
                    You are here
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-gray-600">{blurb}</p>
            </div>
          );
          return (
            <li key={key}>
              {isCurrent ? (
                body
              ) : (
                <Link
                  href={href as never}
                  className="block h-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                >
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
