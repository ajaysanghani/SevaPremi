import { z } from 'zod';
import { PROBLEM_CATEGORIES } from './post-enums';
import { LOCALITY_TYPES } from './inspiration';

// Mirrors the live v2 solution_blueprint_details.workflow_state CHECK
// (supabase/migrations/20260523000005_v2_c4_content.sql, table created as
// solution_details, renamed in 20260622000001). The legacy P1 names
// 'verified'/'retired' map to the v2 'active'/'archived'. Keep in lockstep with
// that CHECK — enforced by packages/db validator-trigger-parity.test.ts.
export const SOLUTION_BLUEPRINT_STATUSES = [
  'draft',
  'in_review',
  'active',
  'rejected',
  'archived',
] as const;

export type SolutionBlueprintStatus = (typeof SOLUTION_BLUEPRINT_STATUSES)[number];

export const solutionBlueprintStatus = z.enum(SOLUTION_BLUEPRINT_STATUSES);

export const VERIFICATION_DECISIONS = ['approve', 'reject'] as const;

export type VerificationDecisionKind = (typeof VERIFICATION_DECISIONS)[number];

export const solutionBlueprintDraftInput = z
  .object({
    title: z.string().trim().min(5, 'Title must be at least 5 characters').max(300),
    summary: z.string().trim().min(20, 'Summary must be at least 20 characters').max(1000),
    methodology_md: z.string().min(50, 'Methodology must be at least 50 characters').max(20000),
    materials_required: z.array(z.string().trim().min(1).max(200)).max(100).default([]),
    estimated_duration_days: z.number().int().positive().max(3650).optional(),
    estimated_cost_inr_min: z.number().int().nonnegative().max(1_000_000_000).optional(),
    estimated_cost_inr_max: z.number().int().nonnegative().max(1_000_000_000).optional(),
    estimated_volunteers_min: z.number().int().positive().max(100_000).optional(),
    applicable_categories: z
      .array(z.enum(PROBLEM_CATEGORIES))
      .min(1, 'Select at least one category'),
    applicable_locality_types: z
      .array(z.enum(LOCALITY_TYPES))
      .min(1, 'Select at least one locality type'),
    inspired_by_post_id: z.string().uuid().optional(),
  })
  .refine(
    (data) =>
      data.estimated_cost_inr_min === undefined ||
      data.estimated_cost_inr_max === undefined ||
      data.estimated_cost_inr_max >= data.estimated_cost_inr_min,
    {
      message: 'estimated_cost_inr_max must be greater than or equal to estimated_cost_inr_min',
      path: ['estimated_cost_inr_max'],
    },
  );

export type SolutionBlueprintDraftInput = z.infer<typeof solutionBlueprintDraftInput>;

export const solutionBlueprintUpdate = solutionBlueprintDraftInput
  .innerType()
  .partial()
  .extend({ status: solutionBlueprintStatus.optional() })
  .refine(
    (data) =>
      data.estimated_cost_inr_min === undefined ||
      data.estimated_cost_inr_max === undefined ||
      data.estimated_cost_inr_max >= data.estimated_cost_inr_min,
    {
      message: 'estimated_cost_inr_max must be greater than or equal to estimated_cost_inr_min',
      path: ['estimated_cost_inr_max'],
    },
  );

export type SolutionBlueprintUpdate = z.infer<typeof solutionBlueprintUpdate>;

export const verificationDecisionSchema = z
  .object({
    decision: z.enum(VERIFICATION_DECISIONS),
    notes: z.string().trim().max(500).optional(),
  })
  .strict();

export type VerificationDecision = z.infer<typeof verificationDecisionSchema>;

// Legal status transitions for solution blueprints. Any pair not listed is rejected.
// These model the v2 workflow_state lifecycle: draft → in_review → active|rejected,
// then active → archived. The DB guard (guard_solution_workflow_state) additionally
// forbids the draft→active shortcut for non-verifiers — consistent with this graph,
// which never lists draft→active. See packages/db validator-trigger-parity.test.ts.
const LEGAL_TRANSITIONS: ReadonlyArray<
  readonly [SolutionBlueprintStatus, SolutionBlueprintStatus]
> = [
  ['draft', 'in_review'],
  ['in_review', 'active'],
  ['in_review', 'rejected'],
  ['active', 'archived'],
];

export function canTransitionStatus(
  from: SolutionBlueprintStatus,
  to: SolutionBlueprintStatus,
): boolean {
  return LEGAL_TRANSITIONS.some(([f, t]) => f === from && t === to);
}
