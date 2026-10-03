import { z } from 'zod';

// Problem ↔ Solution Blueprint mapping (P3.13 Slice 5 / ADR 015). Curated from the
// blueprint editor ("Problems this blueprint addresses") by the blueprint/problem
// author or editorial. Mirrors the role vocabulary in the migration CHECK.
export const PROBLEM_SOLUTION_BLUEPRINT_ROLES = ['addresses', 'recommended'] as const;
export type ProblemSolutionBlueprintRole = (typeof PROBLEM_SOLUTION_BLUEPRINT_ROLES)[number];
export const problemSolutionBlueprintRole = z.enum(PROBLEM_SOLUTION_BLUEPRINT_ROLES);

export const attachProblemBlueprintInput = z.object({
  blueprintContentId: z.string().uuid(),
  // The curator types a problem slug; the server resolves it to a content id.
  problemSlug: z.string().trim().min(1).max(200),
  role: problemSolutionBlueprintRole.default('recommended'),
  position: z.number().int().min(0).max(1000).default(0),
});
export type AttachProblemBlueprintInput = z.infer<typeof attachProblemBlueprintInput>;

export const detachProblemBlueprintInput = z.object({
  blueprintContentId: z.string().uuid(),
  problemContentId: z.string().uuid(),
});
export type DetachProblemBlueprintInput = z.infer<typeof detachProblemBlueprintInput>;
