import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { BlueprintCard, type BlueprintCardData } from '@/components/blueprint-card';

// Home rail surfacing Solution Blueprints — the proven, ready-to-adopt fixes.
// Promoted high on the page (P4.7 slice B). Rendered only when there are
// published blueprints (the parent passes an empty array otherwise).
export function MarketplaceRail({ blueprints }: { blueprints: BlueprintCardData[] }) {
  if (blueprints.length === 0) return null;

  return (
    <section aria-labelledby="home-marketplace" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-saffron-700 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Solution Blueprints
          </p>
          <h2 id="home-marketplace" className="text-sevapremi-ink mt-1 text-xl font-semibold">
            Proven fixes, ready to adapt
          </h2>
        </div>
        <Link
          href="/solution-marketplace"
          className="shrink-0 text-sm font-medium text-[rgb(var(--brand-600))] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Explore
        </Link>
      </div>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
        {blueprints.map((card) => (
          <li key={card.slug}>
            <BlueprintCard card={card} />
          </li>
        ))}
      </ul>

      <div className="mt-5">
        <Link
          href="/solution-marketplace"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[rgb(var(--brand-600))] px-4 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
        >
          Browse all blueprints
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
