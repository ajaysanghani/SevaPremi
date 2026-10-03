'use client';

// Renders a faceted blueprint section (P4.17) from its structured rows rather
// than from `body_md`.
//
// WHY NOT JUST RENDER THE MARKDOWN? Because the lens has to filter individual
// rows, and a markdown-rendered <li> carries no idea of which ages or places it
// belongs to. The rows are the same content the markdown was generated from —
// `facetRowsToMarkdown()` in @sevapremi/validators is the single source — so
// there is no second copy to drift.
//
// Every row is rendered on the server. Filtering only ever hides rows after
// hydration, so a crawler and a no-JS reader see the complete section.

import { useEffect, useMemo, useState } from 'react';
import {
  AGE_BANDS,
  AGE_BAND_VALUES,
  SETTLEMENT_FACET_LABELS,
  type AgeBand,
  type BlueprintFacetRow,
  type BlueprintFacetRowsV1,
  type FacetGrouping,
  type SettlementFacet,
} from '@sevapremi/validators';
import { renderInlineMarkdown } from '@/lib/markdown';
import { useParticipationLens, rowMatches } from './blueprint-participation-lens';

const PLACES = Object.keys(SETTLEMENT_FACET_LABELS) as SettlementFacet[];

export function BlueprintFacetedSection({
  data,
  groupBy,
}: {
  data: BlueprintFacetRowsV1;
  groupBy: FacetGrouping;
}) {
  const lens = useParticipationLens();

  // Filtering is deliberately gated on having mounted. The server (and the
  // first client render, so hydration matches) emits EVERY row regardless of
  // ?age=/?place=, and rows are only hidden once JS is running.
  //
  // This is not belt-and-braces — it is the whole no-JS story. The provider
  // seeds its state from searchParams and every gallery card link now carries
  // the reader's selection, so without this gate a no-JS reader or a screen
  // reader arriving from a filtered gallery would receive a TRUNCATED
  // document and have no way to know rows were missing.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const age = mounted ? (lens?.age ?? null) : null;
  const place = mounted ? (lens?.place ?? null) : null;

  const groups = useMemo(() => buildGroups(data, groupBy), [data, groupBy]);

  const hiddenCount = data.rows.filter((r) => !rowMatches(r, age, place)).length;

  return (
    <div className="text-[0.9375rem]">
      {data.intro && (
        <p className="text-ink mb-4 leading-relaxed">{renderInlineMarkdown(data.intro)}</p>
      )}

      {/* No aria-live here: up to three faceted sections mount per blueprint,
          and three competing announcements per click is worse than none. The
          lens control owns the single announcement. */}
      {hiddenCount > 0 && (
        <p className="text-ink-muted mb-3 text-sm">
          {`Showing ${data.rows.length - hiddenCount} of ${data.rows.length} — ${hiddenCount} apply to other ages or places.`}
        </p>
      )}

      {groups.map((group) => {
        const visible = group.rows.filter((r) => rowMatches(r, age, place));
        return (
          // `hidden` rather than an early return, so the markup exists in the
          // DOM either way and only its visibility changes.
          <div key={group.key} className="mb-5 last:mb-0" hidden={visible.length === 0}>
            {group.heading && (
              <h4 className="text-ink font-display mb-2 text-sm font-bold">
                {group.heading}
                {group.hint && (
                  <span className="text-ink-muted ml-1.5 text-xs font-normal">{group.hint}</span>
                )}
              </h4>
            )}
            <ul className="space-y-1.5">
              {group.rows.map((row, i) => (
                <li
                  key={`${group.key}-${i}`}
                  hidden={!rowMatches(row, age, place)}
                  className="text-ink flex gap-2 leading-relaxed"
                >
                  <span aria-hidden="true" className="text-saffron-700 shrink-0">
                    ·
                  </span>
                  <span>
                    {renderInlineMarkdown(row.text)}
                    {placeSuffix(row, group.key)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Under an age heading, a row limited to some places has to say so — otherwise
 * a villager reads a mega-city instruction as if it were meant for them. Under
 * a settlement heading the place is already the heading, so it is redundant.
 */
function placeSuffix(row: BlueprintFacetRow, groupKey: string) {
  if (groupKey.startsWith('place:')) return null;
  if (!row.settlements || row.settlements.length === PLACES.length) return null;
  const labels = PLACES.filter((p) => row.settlements?.includes(p)).map(
    (p) => SETTLEMENT_FACET_LABELS[p],
  );
  return <span className="text-ink-muted ml-1 text-xs italic">({labels.join(' · ')})</span>;
}

type Group = {
  key: string;
  heading: string | null;
  hint: string | null;
  rows: BlueprintFacetRow[];
};

function buildGroups(data: BlueprintFacetRowsV1, groupBy: FacetGrouping): Group[] {
  if (groupBy === 'none') {
    return [{ key: 'flat', heading: null, hint: null, rows: data.rows }];
  }

  if (groupBy === 'age') {
    return AGE_BAND_VALUES.map((band: AgeBand) => ({
      key: `age:${band}`,
      heading: AGE_BANDS[band].label,
      hint: AGE_BANDS[band].range,
      rows: data.rows.filter((r) => !r.ages || r.ages.includes(band)),
    })).filter((g) => g.rows.length > 0);
  }

  return PLACES.map((slug) => ({
    key: `place:${slug}`,
    heading: SETTLEMENT_FACET_LABELS[slug],
    hint: null,
    rows: data.rows.filter((r) => !r.settlements || r.settlements.includes(slug)),
  })).filter((g) => g.rows.length > 0);
}
