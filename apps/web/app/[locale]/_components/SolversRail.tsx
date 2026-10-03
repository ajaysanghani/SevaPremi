import { ArrowRight, Users } from 'lucide-react';
import { FacetCard } from '@/components/facet-card';
import type { SolverCard } from '@/lib/home-solvers';
import { TrackedHomeLink } from './TrackedHomeLink';

// Home rail putting faces to the solvers — verified experts who vet blueprints
// and innovators building what works. Rendered only when at least a few solvers
// are listed (the parent passes an empty array otherwise). Reuses FacetCard so
// the home cards match the /solution-experts and /solution-innovators directories.
export function SolversRail({ solvers, locale }: { solvers: SolverCard[]; locale: string }) {
  if (solvers.length < 3) return null;

  return (
    <section aria-labelledby="home-solvers" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-accent-indigo inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            The Solvers
          </p>
          <h2 id="home-solvers" className="text-sevapremi-ink mt-1 text-xl font-semibold">
            The people who make solutions real
          </h2>
        </div>
        <TrackedHomeLink
          href="/solution-experts"
          event="home_solvers_rail_click"
          ctaId="header-meet-them"
          locale={locale}
          className="shrink-0 text-sm font-medium text-[rgb(var(--brand-600))] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Meet them
        </TrackedHomeLink>
      </div>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
        {solvers.map((card) => (
          <li key={`${card.kind}:${card.username}`}>
            <FacetCard card={card} kind={card.kind} />
          </li>
        ))}
      </ul>

      <div className="mt-5 flex flex-wrap gap-2">
        <TrackedHomeLink
          href="/solution-experts"
          event="home_solvers_rail_click"
          ctaId="meet-experts"
          locale={locale}
          className="inline-flex min-h-[44px] items-center rounded-full border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
        >
          Meet the experts
        </TrackedHomeLink>
        <TrackedHomeLink
          href="/solution-innovators"
          event="home_solvers_rail_click"
          ctaId="see-innovators"
          locale={locale}
          className="inline-flex min-h-[44px] items-center rounded-full border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
        >
          See the innovators
        </TrackedHomeLink>
        <TrackedHomeLink
          href="/dashboard"
          event="home_solvers_rail_click"
          ctaId="become-solver"
          locale={locale}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[rgb(var(--brand-600))] px-4 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
        >
          Become a solver
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </TrackedHomeLink>
      </div>
    </section>
  );
}
