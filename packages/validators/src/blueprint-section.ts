import { z } from 'zod';

// The 7 parts of a Solution Blueprint (P3.12 Slice 2 / ADR 014 Decision D).
export const BLUEPRINT_SECTION_KINDS = [
  'problem_dossier',
  'solution_blueprint',
  'playbook',
  'sop',
  'roles',
  'tools',
  'metrics',
] as const;

export type BlueprintSectionKind = (typeof BLUEPRINT_SECTION_KINDS)[number];

export const blueprintSectionKind = z.enum(BLUEPRINT_SECTION_KINDS);

// Freemium line (ADR 014 Decision D): free preview = the why/what; paid unlock =
// the how. `roles` + `metrics` stay free-tier context. Entitlement-gated public
// unlock of the premium sections lands in Slice 3.
export const FREE_SECTION_KINDS = [
  'problem_dossier',
  'solution_blueprint',
  'roles',
  'metrics',
] as const;
export const PREMIUM_SECTION_KINDS = ['playbook', 'sop', 'tools'] as const;

export function isPremiumSectionDefault(kind: BlueprintSectionKind): boolean {
  return (PREMIUM_SECTION_KINDS as readonly string[]).includes(kind);
}

// Display order + labels for the authoring form and public render.
export const BLUEPRINT_SECTION_ORDER: readonly BlueprintSectionKind[] = [
  'problem_dossier',
  'solution_blueprint',
  'playbook',
  'sop',
  'roles',
  'tools',
  'metrics',
];

export const BLUEPRINT_SECTION_LABELS: Record<BlueprintSectionKind, string> = {
  problem_dossier: 'Problem Dossier',
  solution_blueprint: 'Solution Blueprint',
  playbook: 'Playbook',
  sop: 'SOPs',
  roles: 'Roles',
  tools: 'Tools',
  metrics: 'Metrics',
};

// P3.13 Slice 2 (ADR 015): the 7 legacy section_kinds map onto BLUEPRINT_OUTLINE
// section_keys. Used by the create-wizard write path (new/actions.ts) AND the
// 20260625000002 blueprint_sections generalize migration's backfill CASE — keep the
// two in lockstep (asserted by blueprint-outline.test.ts).
export const LEGACY_KIND_TO_SECTION_KEY: Record<BlueprintSectionKind, string> = {
  problem_dossier: 'problem-understanding',
  solution_blueprint: 'solution-design',
  playbook: 'playbooks',
  sop: 'sops',
  roles: 'roles-and-team',
  tools: 'toolkits',
  metrics: 'impact-metrics',
};

export const blueprintSectionInput = z.object({
  section_kind: blueprintSectionKind,
  body_md: z.string().max(50_000).default(''),
  position: z.number().int().min(0).max(100).default(0),
  // Optional override; when omitted the server applies isPremiumSectionDefault().
  is_premium: z.boolean().optional(),
});
export type BlueprintSectionInput = z.infer<typeof blueprintSectionInput>;

// The full section set submitted from the authoring form for one blueprint.
export const blueprintSectionsInput = z.object({
  blueprint_content_id: z.string().uuid(),
  sections: z.array(blueprintSectionInput).max(BLUEPRINT_SECTION_KINDS.length),
});
export type BlueprintSectionsInput = z.infer<typeof blueprintSectionsInput>;
