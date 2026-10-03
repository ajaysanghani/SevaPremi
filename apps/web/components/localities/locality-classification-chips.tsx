import {
  LocalityClassificationV1Schema,
  settlementScale,
  ARCHETYPES,
  ECONOMIES,
  DESIGNATIONS,
  type LocationType,
  type Archetype,
} from '@sevapremi/validators';

function isArchetype(value: string): value is Archetype {
  return value in ARCHETYPES;
}

function parseClassification(metadata: unknown) {
  if (!metadata || typeof metadata !== 'object') return null;
  const classification = (metadata as Record<string, unknown>).classification;
  if (!classification) return null;
  const result = LocalityClassificationV1Schema.safeParse(classification);
  if (!result.success) {
    // A classification key IS present (unlike the ordinary unclassified-row
    // case above) but failed to parse — that's data corruption, not an
    // absent value, and worth a signal distinct from silent hiding.
    console.warn('[locality-classification-chips] metadata.classification failed to parse', {
      issues: result.error.issues,
    });
    return null;
  }
  return result.data;
}

export type LocalityClassificationChipsData = {
  scaleLabel: string;
  archetypeLabel: string | null;
  economyLabels: string[];
  designationLabels: string[];
};

/**
 * Pure derivation for the hub header badge strip — no JSX, so it's directly
 * unit-testable (this repo tests component logic, not component rendering;
 * visual rendering is verified via Playwright / preview tools). Returns
 * `null` when the row carries no parseable `metadata.classification`
 * (member-added rows must not show empty-state noise) — P4.1.1 plan §10
 * chunk 4.
 */
export function resolveClassificationChips(
  layer: LocationType,
  metadata: unknown,
  archetype: string | null,
): LocalityClassificationChipsData | null {
  const classification = parseClassification(metadata);
  if (!classification) return null;

  return {
    scaleLabel: settlementScale(layer, classification.population_band),
    archetypeLabel: archetype && isArchetype(archetype) ? ARCHETYPES[archetype].label : null,
    economyLabels: (classification.economies ?? []).slice(0, 3).map((e) => ECONOMIES[e].label),
    designationLabels: (classification.designations ?? []).map((d) => DESIGNATIONS[d].label),
  };
}

// Non-interactive badge — plain text, no link/filter. Every value on this
// strip (including the two sensitive designations) renders through this
// same neutral style; there is no distinct "sensitive" treatment.
function Chip({
  children,
  tone = 'neutral',
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'accent';
}) {
  const toneClass =
    tone === 'accent' ? 'bg-emerald-100 text-emerald-900' : 'bg-gray-100 text-gray-700';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${toneClass}`}
    >
      {children}
    </span>
  );
}

export function LocalityClassificationChips({
  layer,
  metadata,
  archetype,
}: {
  layer: LocationType;
  metadata: unknown;
  archetype: string | null;
}) {
  const data = resolveClassificationChips(layer, metadata, archetype);
  if (!data) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2" aria-label="Place classification">
      <Chip tone="accent">{data.scaleLabel}</Chip>
      {data.archetypeLabel && <Chip tone="accent">{data.archetypeLabel}</Chip>}
      {data.economyLabels.map((label) => (
        <Chip key={label}>{label}</Chip>
      ))}
      {data.designationLabels.map((label) => (
        <Chip key={label}>{label}</Chip>
      ))}
    </div>
  );
}
