// Structured participation facets for the three P4.17 cross-cutting sections
// (`age-participation`, `settlement-adaptation`, `appropriate-technology`).
//
// WHY A SECOND REPRESENTATION AT ALL
// Prose cannot be filtered. The in-page lens ("I am a youth in a Village") and
// the gallery facets both need to know which rows apply to whom, and a
// markdown bullet does not carry that. So each of these sections stores its
// content twice: `body_md` for humans, search engines and no-JS readers, and
// `data` (this shape) for the lens.
//
// The two never drift because `body_md` is GENERATED from `rows` by
// `facetRowsToMarkdown()` below — authors write the rows, never the markdown.
//
// This lives in `blueprint_sections.data jsonb`, which already exists. No
// schema change, so no ADR against the DB v2 freeze.

import { z } from 'zod';
import {
  SETTLEMENT_SCALES,
  SETTLEMENT_SCALE_SLUGS,
  settlementScaleSlug,
  type SettlementScale,
} from './location-classification';

// ---------------------------------------------------------------------------
// age bands
// ---------------------------------------------------------------------------
/**
 * Four bands, as the founder named them. Deliberately coarser than the 0-5 /
 * 6-12 / 13-18 / 19-25 / 26-45 / 60+ breakdown some blueprints use inside
 * `problem-understanding`: that section DIAGNOSES harm, where clinical
 * granularity earns its place. This axis is about ACTION, and four rungs is
 * what a reader can actually hold in their head.
 */
export const AGE_BANDS = {
  kids: { label: 'Kids', range: '0–12' },
  youth: { label: 'Youth', range: '13–25' },
  adults: { label: 'Adults', range: '26–59' },
  seniors: { label: 'Seniors', range: '60+' },
} as const;

export const AGE_BAND_VALUES = Object.keys(AGE_BANDS) as [
  keyof typeof AGE_BANDS,
  ...(keyof typeof AGE_BANDS)[],
];

export const ageBand = z.enum(AGE_BAND_VALUES);
export type AgeBand = z.infer<typeof ageBand>;

// ---------------------------------------------------------------------------
// actor rungs — the six-actor ladder P4.16 established in `roles-and-team`
// ---------------------------------------------------------------------------
/**
 * A second axis over the age one, not a replacement. `roles-and-team` answers
 * WHICH INSTITUTION acts; the age ladder answers WHICH PERSON IN THE HOUSEHOLD.
 * A 12-year-old and a 70-year-old are both "one person" on the actor ladder,
 * and that rung says nothing useful to either.
 */
export const ACTOR_RUNGS = {
  individual: { label: 'One person' },
  family: { label: 'A family' },
  community: { label: 'A local community' },
  ngo: { label: 'An NGO' },
  csr: { label: 'CSR' },
  government: { label: 'Government' },
} as const;

export const ACTOR_RUNG_VALUES = Object.keys(ACTOR_RUNGS) as [
  keyof typeof ACTOR_RUNGS,
  ...(keyof typeof ACTOR_RUNGS)[],
];

export const actorRung = z.enum(ACTOR_RUNG_VALUES);
export type ActorRung = z.infer<typeof actorRung>;

// ---------------------------------------------------------------------------
// facet rows
// ---------------------------------------------------------------------------
// Derived from the one settlement vocabulary, never re-listed — a second copy
// is exactly how the old `SCALE_MAP` drifted through a rename.
const SETTLEMENT_SLUGS = SETTLEMENT_SCALES.map((s) => SETTLEMENT_SCALE_SLUGS[s]) as [
  SettlementFacet,
  ...SettlementFacet[],
];

export const settlementFacet = settlementScaleSlug;
export type SettlementFacet = z.infer<typeof settlementScaleSlug>;

/** Slug → display label, largest first. */
export const SETTLEMENT_FACET_LABELS = Object.fromEntries(
  SETTLEMENT_SCALES.map((s) => [SETTLEMENT_SCALE_SLUGS[s], s]),
) as Record<SettlementFacet, SettlementScale>;

/**
 * One actionable line. An omitted axis means "applies to everyone" — that is
 * the honest default, and it keeps authors from having to enumerate all four
 * age bands on a row that genuinely applies to all of them.
 */
export const blueprintFacetRow = z.object({
  text: z.string().min(3).max(400),
  ages: z.array(ageBand).nonempty().optional(),
  settlements: z.array(settlementFacet).nonempty().optional(),
  actor: actorRung.optional(),
});
export type BlueprintFacetRow = z.infer<typeof blueprintFacetRow>;

export const blueprintFacetRowsV1 = z.object({
  v: z.literal(1),
  /** Optional orienting line rendered above the rows. */
  intro: z.string().max(500).optional(),
  rows: z.array(blueprintFacetRow).min(1).max(60),
});
export type BlueprintFacetRowsV1 = z.infer<typeof blueprintFacetRowsV1>;

/** Which axis the generated markdown reads along. */
export const FACET_GROUPINGS = ['age', 'settlement', 'none'] as const;
export type FacetGrouping = (typeof FACET_GROUPINGS)[number];

/** The three section keys that carry facet rows. */
export const FACETED_SECTION_KEYS = [
  'settlement-adaptation',
  'age-participation',
  'appropriate-technology',
] as const;
export type FacetedSectionKey = (typeof FACETED_SECTION_KEYS)[number];

export function isFacetedSectionKey(key: string): key is FacetedSectionKey {
  return (FACETED_SECTION_KEYS as readonly string[]).includes(key);
}

/**
 * Grouping is a property of the SECTION, not of an individual blueprint —
 * otherwise the same section reads by age on one page and by place on the
 * next. The seed generator and the renderer both read it from here, so the
 * stored markdown and the live render can never group differently.
 */
export const FACET_GROUPING_BY_SECTION: Record<FacetedSectionKey, FacetGrouping> = {
  'settlement-adaptation': 'settlement',
  'age-participation': 'age',
  // Neither axis: this section reads "what helps / what needs no device / what
  // to avoid", and headings would repeat every universal row five times.
  'appropriate-technology': 'none',
};

// ---------------------------------------------------------------------------
// body_md generation — the single source of truth
// ---------------------------------------------------------------------------
const AGE_ORDER = AGE_BAND_VALUES;
const SETTLEMENT_ORDER = SETTLEMENT_SLUGS;

function ageLabel(band: AgeBand): string {
  return `${AGE_BANDS[band].label} (${AGE_BANDS[band].range})`;
}

/**
 * Render facet rows as the markdown that ships in `body_md`. Grouping is by
 * whichever axis the section is primarily about, so the prose reads naturally
 * to someone who never touches the lens — a screen reader, a search crawler,
 * or a printout handed round a gram sabha.
 */
export function facetRowsToMarkdown(data: BlueprintFacetRowsV1, groupBy: FacetGrouping): string {
  const parts: string[] = [];
  if (data.intro) parts.push(data.intro, '');

  if (groupBy === 'none') {
    // Flat list — for sections whose natural order is neither age nor place
    // (the technology section reads "what helps / what needs no device / what
    // to avoid", and forcing headings onto it just repeats every universal row
    // five times).
    for (const row of data.rows) parts.push(`- ${withPlaceSuffix(row)}`);
  } else if (groupBy === 'age') {
    for (const band of AGE_ORDER) {
      const rows = data.rows.filter((r) => !r.ages || r.ages.includes(band));
      if (rows.length === 0) continue;
      parts.push(`### ${ageLabel(band)}`, '');
      for (const row of rows) parts.push(`- ${withPlaceSuffix(row)}`);
      parts.push('');
    }
  } else {
    for (const slug of SETTLEMENT_ORDER) {
      const rows = data.rows.filter((r) => !r.settlements || r.settlements.includes(slug));
      if (rows.length === 0) continue;
      parts.push(`### ${SETTLEMENT_FACET_LABELS[slug]}`, '');
      for (const row of rows) parts.push(`- ${row.text}`);
      parts.push('');
    }
  }

  return parts.join('\n').trimEnd();
}

/**
 * Under an age heading, a row that only applies in some settlements has to say
 * so — otherwise a villager reads a mega-city instruction as if it were meant
 * for them.
 */
function withPlaceSuffix(row: BlueprintFacetRow): string {
  if (!row.settlements || row.settlements.length === SETTLEMENT_ORDER.length) return row.text;
  const labels = SETTLEMENT_ORDER.filter((s) => row.settlements?.includes(s)).map(
    (s) => SETTLEMENT_FACET_LABELS[s],
  );
  return `${row.text} _(${labels.join(' · ')})_`;
}

/** Distinct facet values on a section, for the gallery view and the lens. */
export function facetValues(data: BlueprintFacetRowsV1): {
  ages: AgeBand[];
  settlements: SettlementFacet[];
} {
  const ages = new Set<AgeBand>();
  const settlements = new Set<SettlementFacet>();

  for (const row of data.rows) {
    // An unscoped row applies everywhere, so it contributes every value —
    // otherwise a blueprint whose rows are all universal would look like it
    // serves nobody.
    for (const a of row.ages ?? AGE_ORDER) ages.add(a);
    for (const s of row.settlements ?? SETTLEMENT_ORDER) settlements.add(s);
  }

  return {
    ages: AGE_ORDER.filter((a) => ages.has(a)),
    settlements: SETTLEMENT_ORDER.filter((s) => settlements.has(s)),
  };
}
