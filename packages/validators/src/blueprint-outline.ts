// Versioned canonical 21-section blueprint outline (P3.13 Slice 2 / ADR 015;
// extended to v2 by P4.17).
//
// A blueprint is NOT a flat .md — it's a tree of typed sections scaffolded from
// this constant. The DB (blueprint_sections) persists ONLY filled nodes, keyed by
// `section_key`; empty nodes render from this scaffold with an "Add" affordance +
// a completeness meter. ~Half the sections REFERENCE a live SevaPremi entity (the
// blueprint composes it rather than re-authoring markdown).
//
// Forward (P3.14): AI-draft (`ai_suggestions`) + the Reusable Knowledge Hierarchy
// (Playbook/SOP/Toolkit/KB as first-class content types) + an editable-outline
// table. v1 keeps the outline a code constant (same idiom as the stakeholder
// one-pagers) and stores assets in `media`.

import { z } from 'zod';

export const BLUEPRINT_BLOCK_KINDS = ['prose', 'asset', 'reference'] as const;
export type BlueprintBlockKind = (typeof BLUEPRINT_BLOCK_KINDS)[number];
export const blueprintBlockKind = z.enum(BLUEPRINT_BLOCK_KINDS);

export const BLUEPRINT_SECTION_STATUSES = ['empty', 'needs_input', 'complete'] as const;
export type BlueprintSectionStatus = (typeof BLUEPRINT_SECTION_STATUSES)[number];
export const blueprintSectionStatus = z.enum(BLUEPRINT_SECTION_STATUSES);

export const BLUEPRINT_LAYERS = ['strategy', 'network', 'execution', 'impact'] as const;
export type BlueprintLayer = (typeof BLUEPRINT_LAYERS)[number];

export const BLUEPRINT_LAYER_LABELS: Record<BlueprintLayer, string> = {
  strategy: 'Strategy',
  network: 'Network & Mobilization',
  execution: 'Execution Toolkits',
  impact: 'Impact & Evidence',
};

export type BlueprintOutlineSection = {
  key: string;
  title: string;
  layer: BlueprintLayer;
  block: BlueprintBlockKind;
  /** Strategy = free preview; Execution toolkits = premium-locked (reuses P3.12 is_premium). */
  free: boolean;
  blurb: string;
  /**
   * For `reference` blocks: the live entity type this section composes. The actual
   * entity-pull lands in the slice that owns it — action_circle (Slice 4),
   * profile_facet:expert (PR C), stakeholder/impact_metrics/content:story (later).
   */
  reference?: string;
};

/**
 * v2 (P4.17) adds three cross-cutting sections — `settlement-adaptation`,
 * `age-participation`, `appropriate-technology`. All three are free: who can
 * take part is the public good, and paywalling it would contradict the whole
 * point of the ladder. The paid tier stays the four execution toolkits.
 */
export const BLUEPRINT_OUTLINE_VERSION = 2;

export const BLUEPRINT_OUTLINE: readonly BlueprintOutlineSection[] = [
  // ── Strategy (free preview) ─────────────────────────────────────────────
  {
    key: 'problem-understanding',
    title: 'Problem Understanding',
    layer: 'strategy',
    block: 'prose',
    free: true,
    blurb: 'The data, root causes, and who is affected.',
  },
  {
    key: 'vision-and-goals',
    title: 'Vision & Goals',
    layer: 'strategy',
    block: 'prose',
    free: true,
    blurb: 'The change this blueprint aims to create.',
  },
  {
    key: 'solution-design',
    title: 'Solution Design',
    layer: 'strategy',
    block: 'prose',
    free: true,
    blurb: 'The core approach and why it works.',
  },
  {
    key: 'settlement-adaptation',
    title: 'What Changes by Place Size',
    layer: 'strategy',
    block: 'prose',
    free: true,
    blurb: 'How the same solution adapts from a Mega City to a Village.',
  },
  {
    key: 'theory-of-change',
    title: 'Theory of Change',
    layer: 'strategy',
    block: 'prose',
    free: true,
    blurb: 'Inputs → activities → outcomes → impact.',
  },
  {
    key: 'beneficiaries',
    title: 'Beneficiaries',
    layer: 'strategy',
    block: 'prose',
    free: true,
    blurb: 'Who benefits, and how participation is shaped.',
  },
  {
    key: 'age-participation',
    title: 'Who Does What, By Age',
    layer: 'strategy',
    block: 'prose',
    free: true,
    blurb: 'What kids, youth, adults and seniors can each do.',
  },
  // ── Network & Mobilization (free; several compose live entities) ─────────
  {
    key: 'roles-and-team',
    title: 'Roles & Team',
    layer: 'network',
    block: 'prose',
    free: true,
    blurb: 'The roles an Action Circle needs to run this.',
  },
  {
    key: 'community-mobilization',
    title: 'Community Mobilization',
    layer: 'network',
    block: 'reference',
    free: true,
    reference: 'action_circle',
    blurb: 'Action Circles applying this blueprint.',
  },
  {
    key: 'expert-support',
    title: 'Expert Support',
    layer: 'network',
    block: 'reference',
    free: true,
    reference: 'profile_facet:expert',
    blurb: 'Domain experts who can verify and guide.',
  },
  {
    key: 'partnerships',
    title: 'Partnerships',
    layer: 'network',
    block: 'reference',
    free: true,
    reference: 'stakeholder',
    blurb: 'Organizations and NGOs that can co-deliver.',
  },
  {
    key: 'funding',
    title: 'Funding & Resources',
    layer: 'network',
    block: 'prose',
    free: true,
    blurb: 'Budget envelope and where support comes from.',
  },
  // ── Execution Toolkits (premium-locked) ─────────────────────────────────
  {
    key: 'playbooks',
    title: 'Playbooks',
    layer: 'execution',
    block: 'prose',
    free: false,
    blurb: 'Step-by-step plays to run the solution.',
  },
  {
    key: 'sops',
    title: 'SOPs',
    layer: 'execution',
    block: 'prose',
    free: false,
    blurb: 'Standard operating procedures for the team.',
  },
  {
    key: 'toolkits',
    title: 'Toolkits',
    layer: 'execution',
    block: 'prose',
    free: false,
    blurb: 'Templates, checklists, and ready-to-use tools.',
  },
  {
    key: 'resources-and-assets',
    title: 'Resources & Assets',
    layer: 'execution',
    block: 'asset',
    free: false,
    blurb: 'Posters, decks, and downloadable files.',
  },
  {
    key: 'appropriate-technology',
    title: 'Fair & Affordable Technology',
    layer: 'execution',
    block: 'prose',
    free: true,
    blurb: 'What tech actually helps here, at what cost — and what to avoid.',
  },
  {
    key: 'risks-and-mitigations',
    title: 'Risks & Mitigations',
    layer: 'execution',
    block: 'prose',
    free: true,
    blurb: 'What can go wrong and how to handle it.',
  },
  // ── Impact & Evidence (free; reference evidence) ────────────────────────
  {
    key: 'impact-metrics',
    title: 'Impact Metrics',
    layer: 'impact',
    block: 'reference',
    free: true,
    reference: 'impact_metrics',
    blurb: 'The outcomes this blueprint tracks.',
  },
  {
    key: 'milestones',
    title: 'Milestones',
    layer: 'impact',
    block: 'prose',
    free: true,
    blurb: 'The stages from launch to lasting impact.',
  },
  {
    key: 'stories-and-evidence',
    title: 'Stories & Evidence',
    layer: 'impact',
    block: 'reference',
    free: true,
    reference: 'content:story',
    blurb: 'Real outcomes from circles that ran this.',
  },
] as const;

export function blueprintOutlineKeys(): string[] {
  return BLUEPRINT_OUTLINE.map((s) => s.key);
}

export function findOutlineSection(key: string): BlueprintOutlineSection | undefined {
  return BLUEPRINT_OUTLINE.find((s) => s.key === key);
}

/** A section_key is premium iff the outline node exists and is not free. */
export function isPremiumSectionKey(key: string): boolean {
  return BLUEPRINT_OUTLINE.some((s) => s.key === key && !s.free);
}

export function blueprintLayerSections(layer: BlueprintLayer): BlueprintOutlineSection[] {
  return BLUEPRINT_OUTLINE.filter((s) => s.layer === layer);
}

// Per-section save from the /[slug]/edit authoring editor (P3.13 Slice 3). One row
// per (blueprint, section_key). `section_key` must be a real outline key; `data`
// carries block-specific extras (asset media key, reference filter). `is_premium`
// is optional — the server applies isPremiumSectionKey() when omitted.
export const blueprintSectionUpsertInput = z.object({
  blueprint_content_id: z.string().uuid(),
  section_key: z
    .string()
    .refine((k) => BLUEPRINT_OUTLINE.some((s) => s.key === k), 'Unknown section'),
  block_kind: blueprintBlockKind.default('prose'),
  body_md: z.string().max(50_000).default(''),
  data: z.record(z.unknown()).default({}),
  status: blueprintSectionStatus.default('needs_input'),
  is_premium: z.boolean().optional(),
  position: z.number().int().min(0).max(1000).default(0),
});
export type BlueprintSectionUpsertInput = z.infer<typeof blueprintSectionUpsertInput>;
