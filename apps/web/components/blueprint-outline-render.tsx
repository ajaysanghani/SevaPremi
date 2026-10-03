// Renders a Solution Blueprint's BLUEPRINT_OUTLINE section tree (P3.13 Slice 2,
// redesigned in P4.10) in two modes:
//
//   PUBLIC (no editHref) — a readable document: only FILLED sections render, grouped
//   by layer with numbered headings; LOCKED premium rows render as unlock teasers.
//   Empty scaffold stubs are hidden — a public visitor should read a document, not a
//   wireframe. When nothing is filled at all, a compact "inside every Blueprint"
//   structure panel stands in for the document.
//
//   AUTHOR/EDITORIAL (editHref set) — the working scaffold: completeness meter, every
//   outline node (filled, locked, or empty with an "Add" link to the section editor).
//
// Bodies are markdown (renderMarkdown); pure presentation — the parent resolves
// stored rows + the locked set via RLS.

import { Lock, Plus, Layers } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { renderMarkdown } from '@/lib/markdown';
import {
  BLUEPRINT_OUTLINE,
  BLUEPRINT_LAYERS,
  BLUEPRINT_LAYER_LABELS,
  FACET_GROUPING_BY_SECTION,
  isFacetedSectionKey,
  type BlueprintFacetRowsV1,
  type BlueprintOutlineSection,
} from '@sevapremi/validators';
import { BlueprintFacetedSection } from './blueprint-faceted-section';

export type StoredBlueprintSection = {
  body: string;
  blockKind: string;
  isPremium: boolean;
  status: string;
  /** P4.17: present only on the three faceted sections, and only if `data` parsed. */
  facets?: BlueprintFacetRowsV1;
};

type Props = {
  sections: Map<string, StoredBlueprintSection>;
  lockedKeys: ReadonlySet<string>;
  isAuthor: boolean;
  /** Pre-formatted unlock price (e.g. "₹500" or "from ₹200") for locked teasers. */
  unlockLabel?: string | null;
  /** When set (author/editorial), render the full scaffold with "Add" links. */
  editHref?: string;
};

// Static Tailwind width classes (no inline styles — CLAUDE.md rule). The meter
// quantises completeness to twelfths, the closest standard fraction to /18.
const TWELFTH_WIDTH = [
  'w-0',
  'w-1/12',
  'w-2/12',
  'w-3/12',
  'w-4/12',
  'w-5/12',
  'w-6/12',
  'w-7/12',
  'w-8/12',
  'w-9/12',
  'w-10/12',
  'w-11/12',
  'w-full',
] as const;

export function BlueprintOutlineRender({
  sections,
  lockedKeys,
  isAuthor,
  unlockLabel,
  editHref,
}: Props) {
  const isWorkingView = Boolean(editHref);

  // Public readers see filled sections + locked teasers only.
  const visibleFor = (node: BlueprintOutlineSection) =>
    isWorkingView || Boolean(sections.get(node.key)?.body) || lockedKeys.has(node.key);

  const visibleCount = BLUEPRINT_OUTLINE.filter(visibleFor).length;

  // Nothing filled, nothing locked, not the author: a compact structure promise
  // instead of 18 empty stubs.
  if (!isWorkingView && visibleCount === 0) {
    return (
      <section
        aria-label="Blueprint structure"
        className="bg-surface-sunken border-border mb-10 rounded-2xl border p-5 sm:p-6"
      >
        <h2 className="font-display text-ink text-heading flex items-center gap-2 font-bold">
          <Layers className="text-saffron-700 h-5 w-5" aria-hidden="true" />
          Inside every Blueprint
        </h2>
        <p className="text-ink-muted mt-2 max-w-2xl text-sm leading-relaxed">
          Blueprints grow into a full working document — strategy, mobilization, execution toolkits
          and evidence. The author and verifying experts are composing these sections.
        </p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {BLUEPRINT_LAYERS.map((layer) => (
            <div key={layer} className="bg-surface-raised rounded-xl p-4 ring-1 ring-black/5">
              <dt className="text-saffron-700 text-xs font-semibold uppercase tracking-wider">
                {BLUEPRINT_LAYER_LABELS[layer]}
              </dt>
              <dd className="text-ink-muted mt-1.5 text-sm leading-relaxed">
                {BLUEPRINT_OUTLINE.filter((s) => s.layer === layer)
                  .map((s) => s.title)
                  .join(' · ')}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    );
  }

  const total = BLUEPRINT_OUTLINE.length;
  // Count only outline-member keys so an orphan section_key (not in the outline,
  // hence never rendered) can't push the meter past 100%.
  const filled = BLUEPRINT_OUTLINE.filter((s) => sections.get(s.key)?.status === 'complete').length;
  const pct = Math.round((filled / total) * 100);
  const widthClass = TWELFTH_WIDTH[Math.round((filled / total) * 12)];

  // Running number across visible prose sections gives the public view the feel
  // of a structured document ("01 Problem Understanding …").
  let sectionNumber = 0;

  return (
    <section className="mb-10" aria-label="Blueprint sections">
      {isWorkingView && (
        <div className="bg-surface-sunken border-border mb-8 rounded-xl border p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-ink font-medium">Blueprint completeness</span>
            <span className="text-ink-muted">
              {filled} of {total} sections
            </span>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-black/10"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Blueprint completeness: ${pct}%`}
          >
            <div className={`bg-brand-600 h-full rounded-full ${widthClass}`} />
          </div>
        </div>
      )}

      {BLUEPRINT_LAYERS.map((layer) => {
        const layerSections = BLUEPRINT_OUTLINE.filter((s) => s.layer === layer && visibleFor(s));
        if (layerSections.length === 0) return null;
        return (
          <div key={layer} className="mb-10 last:mb-0">
            <h2 className="mb-5 flex items-center gap-2.5">
              <span
                className="bg-sevapremi-saffronRule h-5 w-1.5 shrink-0 rounded-full"
                aria-hidden="true"
              />
              <span className="text-ink-muted text-xs font-semibold uppercase tracking-[0.14em]">
                {BLUEPRINT_LAYER_LABELS[layer]}
              </span>
            </h2>
            <div className="space-y-8">
              {layerSections.map((node) => {
                const stored = sections.get(node.key);
                if (!isWorkingView && stored?.body) sectionNumber += 1;
                return (
                  <OutlineNode
                    key={node.key}
                    node={node}
                    stored={stored}
                    locked={lockedKeys.has(node.key)}
                    isAuthor={isAuthor}
                    unlockLabel={unlockLabel}
                    editHref={editHref}
                    number={!isWorkingView && stored?.body ? sectionNumber : null}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}

function OutlineNode({
  node,
  stored,
  locked,
  isAuthor,
  unlockLabel,
  editHref,
  number,
}: {
  node: BlueprintOutlineSection;
  stored?: StoredBlueprintSection;
  locked: boolean;
  isAuthor: boolean;
  unlockLabel?: string | null;
  editHref?: string;
  number: number | null;
}) {
  return (
    <div>
      <h3 className="text-ink mb-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        {number !== null && (
          <span
            className="text-saffron-700 font-display text-sm font-bold tabular-nums"
            aria-hidden="true"
          >
            {String(number).padStart(2, '0')}
          </span>
        )}
        <span className="font-display text-heading font-bold tracking-tight">{node.title}</span>
        {!node.free && (
          <span className="bg-saffron-100 text-saffron-800 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
            Premium
          </span>
        )}
        {stored && stored.isPremium && !isAuthor && (
          <span className="text-success bg-success/10 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
            Unlocked
          </span>
        )}
      </h3>

      {stored?.facets && isFacetedSectionKey(node.key) ? (
        // Rendered from rows so the lens can filter them. `body_md` holds the
        // equivalent markdown and is what a non-parsing payload falls back to.
        <BlueprintFacetedSection
          data={stored.facets}
          groupBy={FACET_GROUPING_BY_SECTION[node.key]}
        />
      ) : stored?.body ? (
        <div className="text-[0.9375rem]">{renderMarkdown(stored.body)}</div>
      ) : locked ? (
        <div className="border-saffron-300 bg-saffron-50/60 rounded-xl border border-dashed px-4 py-4 text-center">
          <p className="text-saffron-900 inline-flex items-center gap-1.5 text-sm font-medium">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            {unlockLabel ? `Unlock for ${unlockLabel}` : 'Paid access required'}
          </p>
          <p className="text-saffron-900 mt-1 text-xs">{node.blurb}</p>
        </div>
      ) : stored ? (
        <p className="text-ink-muted text-sm italic">{node.blurb}</p>
      ) : (
        <div className="text-ink-muted text-sm">
          <p>
            {node.blurb}
            {node.block === 'reference' && (
              <span className="ml-1 italic">Composed as the marketplace grows.</span>
            )}
          </p>
          {editHref && (
            <Link
              href={editHref as never}
              className="text-brand-700 focus-visible:outline-ring mt-1 inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              Add {node.title}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
