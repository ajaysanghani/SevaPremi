import { describe, it, expect } from 'vitest';
import {
  attachProblemBlueprintInput,
  detachProblemBlueprintInput,
  PROBLEM_SOLUTION_BLUEPRINT_ROLES,
} from './problem-blueprint';

const UUID = '00000000-0000-0000-0000-000000000001';

describe('attachProblemBlueprintInput', () => {
  it('accepts a valid attach and defaults role + position', () => {
    const r = attachProblemBlueprintInput.safeParse({
      blueprintContentId: UUID,
      problemSlug: 'broken-road',
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.role).toBe('recommended');
      expect(r.data.position).toBe(0);
    }
  });

  it('rejects a bad role and a blank slug', () => {
    expect(
      attachProblemBlueprintInput.safeParse({
        blueprintContentId: UUID,
        problemSlug: 'x',
        role: 'solves',
      }).success,
    ).toBe(false);
    expect(
      attachProblemBlueprintInput.safeParse({ blueprintContentId: UUID, problemSlug: '' }).success,
    ).toBe(false);
  });

  it('rejects a non-uuid blueprint id', () => {
    expect(
      attachProblemBlueprintInput.safeParse({ blueprintContentId: 'nope', problemSlug: 'x' })
        .success,
    ).toBe(false);
  });

  it('exposes exactly the two roles', () => {
    expect([...PROBLEM_SOLUTION_BLUEPRINT_ROLES]).toEqual(['addresses', 'recommended']);
  });
});

describe('detachProblemBlueprintInput', () => {
  it('requires both ids as uuids', () => {
    expect(
      detachProblemBlueprintInput.safeParse({ blueprintContentId: UUID, problemContentId: UUID })
        .success,
    ).toBe(true);
    expect(
      detachProblemBlueprintInput.safeParse({ blueprintContentId: UUID, problemContentId: 'x' })
        .success,
    ).toBe(false);
  });
});
