'use client';

// The in-page participation lens (P4.17).
//
// "I am a ___ in a ___" — pick an age band and a place size, and the three
// faceted sections (`age-participation`, `settlement-adaptation`,
// `appropriate-technology`) narrow to the rows that apply to you.
//
// PROGRESSIVE ENHANCEMENT IS THE WHOLE DESIGN. The server renders every row,
// always. This component only hides rows after hydration. With JS off, a
// crawler or a reader on a bad connection gets the complete document — which
// is what keeps hard rule 4 (SEO) and hard rule 9 (a11y) intact. Nothing here
// fetches; the filter is pure client-side state over already-present content.
//
// State lives in the URL (`?age=youth&place=village`) so a reader can send
// someone else exactly the view that applies to them.

import { createContext, useContext, useMemo, useState, useCallback, type ReactNode } from 'react';
import { Users, X } from 'lucide-react';
import {
  AGE_BANDS,
  AGE_BAND_VALUES,
  SETTLEMENT_FACET_LABELS,
  SETTLEMENT_SCALE_RANGES,
  type AgeBand,
  type BlueprintFacetRow,
  type SettlementFacet,
} from '@sevapremi/validators';

type LensState = {
  age: AgeBand | null;
  place: SettlementFacet | null;
  setAge: (v: AgeBand | null) => void;
  setPlace: (v: SettlementFacet | null) => void;
  clear: () => void;
  active: boolean;
};

const LensContext = createContext<LensState | null>(null);

/** Rows match when every ACTIVE axis matches. An unscoped axis applies to all. */
export function rowMatches(
  row: Pick<BlueprintFacetRow, 'ages' | 'settlements'>,
  age: AgeBand | null,
  place: SettlementFacet | null,
): boolean {
  if (age && row.ages && !row.ages.includes(age)) return false;
  if (place && row.settlements && !row.settlements.includes(place)) return false;
  return true;
}

/**
 * Initial state comes from the SERVER (page.tsx parses searchParams), not from
 * `useSearchParams`. That avoids the static-rendering bailout entirely, means a
 * shared `?age=…&place=…` link is already filtered in the first paint, and
 * keeps the outline out of any Suspense fallback — a `null` fallback around the
 * document would have dropped the whole blueprint from the SSR HTML.
 *
 * URL updates go through `history.replaceState`, not the router: this is pure
 * client-side view state over content that is already present, so a server
 * round-trip would be latency for nothing.
 */
export function ParticipationLensProvider({
  initialAge = null,
  initialPlace = null,
  children,
}: {
  initialAge?: AgeBand | null;
  initialPlace?: SettlementFacet | null;
  children: ReactNode;
}) {
  const [age, setAgeState] = useState<AgeBand | null>(initialAge);
  const [place, setPlaceState] = useState<SettlementFacet | null>(initialPlace);

  const syncUrl = useCallback((nextAge: AgeBand | null, nextPlace: SettlementFacet | null) => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (nextAge) params.set('age', nextAge);
    else params.delete('age');
    if (nextPlace) params.set('place', nextPlace);
    else params.delete('place');
    const qs = params.toString();
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  }, []);

  const value = useMemo<LensState>(
    () => ({
      age,
      place,
      setAge: (v) => {
        setAgeState(v);
        syncUrl(v, place);
      },
      setPlace: (v) => {
        setPlaceState(v);
        syncUrl(age, v);
      },
      clear: () => {
        setAgeState(null);
        setPlaceState(null);
        syncUrl(null, null);
      },
      active: Boolean(age || place),
    }),
    [age, place, syncUrl],
  );

  return <LensContext.Provider value={value}>{children}</LensContext.Provider>;
}

/**
 * Returns null outside a provider so faceted sections stay renderable in
 * isolation (the author/editorial view mounts them without the lens).
 */
export function useParticipationLens(): LensState | null {
  return useContext(LensContext);
}

const PLACES = Object.keys(SETTLEMENT_FACET_LABELS) as SettlementFacet[];

export function ParticipationLensControl() {
  const lens = useParticipationLens();
  if (!lens) return null;

  return (
    <div className="bg-surface-sunken border-border sticky top-0 z-20 mb-8 rounded-2xl border p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Users className="text-saffron-700 h-4 w-4 shrink-0" aria-hidden="true" />
        <h2 className="text-ink text-sm font-semibold">Find what applies to you</h2>
        {lens.active && (
          <button
            type="button"
            onClick={lens.clear}
            className="text-brand-700 focus-visible:outline-ring ml-auto inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            Show everything
          </button>
        )}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <fieldset>
          <legend className="text-ink-muted mb-1.5 text-xs font-semibold uppercase tracking-wider">
            I am a
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {AGE_BAND_VALUES.map((band) => (
              <LensChip
                key={band}
                selected={lens.age === band}
                onClick={() => lens.setAge(lens.age === band ? null : band)}
                label={AGE_BANDS[band].label}
                range={AGE_BANDS[band].range}
              />
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-ink-muted mb-1.5 text-xs font-semibold uppercase tracking-wider">
            in a
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {PLACES.map((slug) => (
              <LensChip
                key={slug}
                selected={lens.place === slug}
                onClick={() => lens.setPlace(lens.place === slug ? null : slug)}
                label={SETTLEMENT_FACET_LABELS[slug]}
                range={SETTLEMENT_SCALE_RANGES[SETTLEMENT_FACET_LABELS[slug]]}
              />
            ))}
          </div>
        </fieldset>
      </div>

      {/* The ONE live region for the whole page. It lives here rather than in
          each faceted section because a blueprint mounts up to three of those,
          and three competing announcements per click is worse than silence. */}
      <p aria-live="polite" className="sr-only">
        {lens.active
          ? `Filtered to ${lens.age ? AGE_BANDS[lens.age].label : 'any age'} in ${
              lens.place ? SETTLEMENT_FACET_LABELS[lens.place] : 'any place'
            }.`
          : 'Showing every action, for all ages and places.'}
      </p>
    </div>
  );
}

function LensChip({
  selected,
  onClick,
  label,
  range,
}: {
  selected: boolean;
  onClick: () => void;
  label: string;
  range: string;
}) {
  // Selection is carried by background AND aria-pressed, never by colour alone.
  // The range is a VISIBLE label, not a `title`: title never appears on touch
  // and screen readers announce it inconsistently, so on a mobile-first product
  // it amounts to not saying it at all.
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`focus-visible:outline-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
        selected
          ? 'border-brand-700 bg-brand-700 font-semibold text-white'
          : 'border-border text-ink bg-white hover:bg-black/5'
      }`}
    >
      {label}
      <span className={selected ? 'text-white/75' : 'text-ink-muted'}>{range}</span>
    </button>
  );
}
