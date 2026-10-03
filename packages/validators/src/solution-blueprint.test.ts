import { describe, it, expect } from 'vitest';
import {
  SOLUTION_BLUEPRINT_STATUSES,
  VERIFICATION_DECISIONS,
  canTransitionStatus,
  solutionBlueprintDraftInput,
  solutionBlueprintUpdate,
  verificationDecisionSchema,
  type SolutionBlueprintStatus,
} from './solution-blueprint';

const validDraft = {
  title: 'Composting toilets for rural panchayats',
  summary:
    'A reusable methodology for installing low-water composting toilets in panchayats with limited sewage infrastructure.',
  methodology_md:
    'Step 1: survey households and sanitation gaps.\nStep 2: source materials.\nStep 3: train two local masons before kickoff.',
  materials_required: ['bricks', 'cement', 'PVC pipes', 'compost starter'],
  estimated_duration_days: 60,
  estimated_cost_inr_min: 25_000,
  estimated_cost_inr_max: 80_000,
  estimated_volunteers_min: 4,
  applicable_categories: ['sanitation', 'health'] as const,
  applicable_locality_types: ['rural_village', 'panchayat'] as const,
  inspired_by_post_id: '00000000-0000-0000-0000-000000000001',
};

describe('SOLUTION_BLUEPRINT_STATUSES', () => {
  it('exposes exactly the 5 v2 workflow_state values in order', () => {
    expect(SOLUTION_BLUEPRINT_STATUSES).toEqual([
      'draft',
      'in_review',
      'active',
      'rejected',
      'archived',
    ]);
  });
});

describe('VERIFICATION_DECISIONS', () => {
  it('exposes exactly approve and reject', () => {
    expect(VERIFICATION_DECISIONS).toEqual(['approve', 'reject']);
  });
});

describe('canTransitionStatus — full 5×5 matrix', () => {
  // Snapshot every (from, to) pair. Only the 4 legal transitions return true.
  const LEGAL_PAIRS = new Set<string>([
    'draft->in_review',
    'in_review->active',
    'in_review->rejected',
    'active->archived',
  ]);

  it('returns true for exactly the 4 legal pairs and false for all 21 others', () => {
    const matrix: Record<string, boolean> = {};
    for (const from of SOLUTION_BLUEPRINT_STATUSES) {
      for (const to of SOLUTION_BLUEPRINT_STATUSES) {
        matrix[`${from}->${to}`] = canTransitionStatus(
          from as SolutionBlueprintStatus,
          to as SolutionBlueprintStatus,
        );
      }
    }

    const legalCount = Object.values(matrix).filter((v) => v === true).length;
    expect(legalCount).toBe(4);

    for (const [pair, allowed] of Object.entries(matrix)) {
      expect(allowed).toBe(LEGAL_PAIRS.has(pair));
    }
  });

  it('matches the snapshot of the legal transition graph', () => {
    const legal = SOLUTION_BLUEPRINT_STATUSES.flatMap((from) =>
      SOLUTION_BLUEPRINT_STATUSES.filter((to) =>
        canTransitionStatus(from as SolutionBlueprintStatus, to as SolutionBlueprintStatus),
      ).map((to) => `${from} -> ${to}`),
    );
    expect(legal).toEqual([
      'draft -> in_review',
      'in_review -> active',
      'in_review -> rejected',
      'active -> archived',
    ]);
  });

  it('rejects no-op self-transitions for every status', () => {
    for (const s of SOLUTION_BLUEPRINT_STATUSES) {
      expect(canTransitionStatus(s as SolutionBlueprintStatus, s as SolutionBlueprintStatus)).toBe(
        false,
      );
    }
  });
});

describe('solutionBlueprintDraftInput', () => {
  it('accepts a valid draft', () => {
    const result = solutionBlueprintDraftInput.safeParse(validDraft);
    expect(result.success).toBe(true);
  });

  it('rejects when methodology_md is missing', () => {
    const { methodology_md: _drop, ...withoutMethodology } = validDraft;
    const result = solutionBlueprintDraftInput.safeParse(withoutMethodology);
    expect(result.success).toBe(false);
  });

  it('rejects when methodology_md is shorter than 50 chars', () => {
    const result = solutionBlueprintDraftInput.safeParse({
      ...validDraft,
      methodology_md: 'too short',
    });
    expect(result.success).toBe(false);
  });

  it('rejects when title is shorter than 5 chars', () => {
    const result = solutionBlueprintDraftInput.safeParse({ ...validDraft, title: 'hi' });
    expect(result.success).toBe(false);
  });

  it('rejects when applicable_categories is empty', () => {
    const result = solutionBlueprintDraftInput.safeParse({
      ...validDraft,
      applicable_categories: [],
    });
    expect(result.success).toBe(false);
  });

  it('rejects when applicable_locality_types is empty', () => {
    const result = solutionBlueprintDraftInput.safeParse({
      ...validDraft,
      applicable_locality_types: [],
    });
    expect(result.success).toBe(false);
  });

  it('rejects when applicable_categories contains an unknown value', () => {
    const result = solutionBlueprintDraftInput.safeParse({
      ...validDraft,
      applicable_categories: ['not_a_real_category'],
    });
    expect(result.success).toBe(false);
  });

  it('rejects when estimated_cost_inr_max is less than estimated_cost_inr_min', () => {
    const result = solutionBlueprintDraftInput.safeParse({
      ...validDraft,
      estimated_cost_inr_min: 50_000,
      estimated_cost_inr_max: 10_000,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const flagged = result.error.issues.some((issue) =>
        issue.path.includes('estimated_cost_inr_max'),
      );
      expect(flagged).toBe(true);
    }
  });

  it('accepts when only one of cost_min / cost_max is set', () => {
    const onlyMin = solutionBlueprintDraftInput.safeParse({
      ...validDraft,
      estimated_cost_inr_min: 50_000,
      estimated_cost_inr_max: undefined,
    });
    const onlyMax = solutionBlueprintDraftInput.safeParse({
      ...validDraft,
      estimated_cost_inr_min: undefined,
      estimated_cost_inr_max: 50_000,
    });
    expect(onlyMin.success).toBe(true);
    expect(onlyMax.success).toBe(true);
  });

  it('accepts when cost_max equals cost_min', () => {
    const result = solutionBlueprintDraftInput.safeParse({
      ...validDraft,
      estimated_cost_inr_min: 40_000,
      estimated_cost_inr_max: 40_000,
    });
    expect(result.success).toBe(true);
  });

  it('rejects when inspired_by_post_id is not a valid uuid', () => {
    const result = solutionBlueprintDraftInput.safeParse({
      ...validDraft,
      inspired_by_post_id: 'not-a-uuid',
    });
    expect(result.success).toBe(false);
  });
});

describe('solutionBlueprintUpdate', () => {
  it('accepts an empty patch (all fields optional)', () => {
    const result = solutionBlueprintUpdate.safeParse({});
    expect(result.success).toBe(true);
  });

  it('accepts a status-only patch', () => {
    const result = solutionBlueprintUpdate.safeParse({ status: 'in_review' });
    expect(result.success).toBe(true);
  });

  it('rejects an unknown status value (legacy P1 names are no longer valid)', () => {
    expect(solutionBlueprintUpdate.safeParse({ status: 'verified' }).success).toBe(false);
    expect(solutionBlueprintUpdate.safeParse({ status: 'retired' }).success).toBe(false);
  });

  it('still enforces cost_max >= cost_min on partial updates', () => {
    const result = solutionBlueprintUpdate.safeParse({
      estimated_cost_inr_min: 1000,
      estimated_cost_inr_max: 500,
    });
    expect(result.success).toBe(false);
  });
});

describe('verificationDecisionSchema', () => {
  it('accepts approve with no notes', () => {
    expect(verificationDecisionSchema.safeParse({ decision: 'approve' }).success).toBe(true);
  });

  it('accepts reject with notes', () => {
    expect(
      verificationDecisionSchema.safeParse({ decision: 'reject', notes: 'lacks evidence' }).success,
    ).toBe(true);
  });

  it('rejects an unknown decision', () => {
    expect(verificationDecisionSchema.safeParse({ decision: 'defer' }).success).toBe(false);
  });

  it('rejects notes longer than 500 chars', () => {
    expect(
      verificationDecisionSchema.safeParse({ decision: 'reject', notes: 'x'.repeat(501) }).success,
    ).toBe(false);
  });

  it('rejects unknown top-level keys (strict schema)', () => {
    expect(
      verificationDecisionSchema.safeParse({ decision: 'approve', verifier_id: 'abc' }).success,
    ).toBe(false);
  });
});
