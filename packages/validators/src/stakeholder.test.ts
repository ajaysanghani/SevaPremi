import { describe, it, expect } from 'vitest';
import {
  createStakeholderSchema,
  linkStakeholderSchema,
  notifyStakeholderSchema,
} from './stakeholder';

const UUID_A = '00000000-0000-0000-0000-000000000001';
const UUID_B = '00000000-0000-0000-0000-000000000002';

describe('createStakeholderSchema', () => {
  it('U1: accepts minimal valid input', () => {
    const result = createStakeholderSchema.safeParse({ name: 'Goonj', role: 'ngo' });
    expect(result.success).toBe(true);
  });

  it('U2: rejects invalid role', () => {
    const result = createStakeholderSchema.safeParse({ name: 'X', role: 'random' });
    expect(result.success).toBe(false);
  });

  it('U3: rejects malformed pincode', () => {
    const result = createStakeholderSchema.safeParse({ name: 'X', role: 'ngo', pincode: '12' });
    expect(result.success).toBe(false);
  });

  it('U4: rejects non-URL website', () => {
    const result = createStakeholderSchema.safeParse({
      name: 'X',
      role: 'ngo',
      website: 'not-a-url',
    });
    expect(result.success).toBe(false);
  });

  it('U5: rejects verified=true (strict schema strips unknown keys with error)', () => {
    const result = createStakeholderSchema.safeParse({
      name: 'X',
      role: 'ngo',
      verified: true,
    });
    expect(result.success).toBe(false);
  });
});

describe('linkStakeholderSchema', () => {
  it('U6: rejects unknown relevance', () => {
    const result = linkStakeholderSchema.safeParse({
      post_id: UUID_A,
      stakeholder_id: UUID_B,
      relevance: 'random',
    });
    expect(result.success).toBe(false);
  });

  it('accepts all valid relevance kinds', () => {
    for (const relevance of ['owner', 'notified', 'follower']) {
      expect(
        linkStakeholderSchema.safeParse({ post_id: UUID_A, stakeholder_id: UUID_B, relevance })
          .success,
      ).toBe(true);
    }
  });
});

describe('notifyStakeholderSchema', () => {
  it('U7: requires both IDs', () => {
    expect(notifyStakeholderSchema.safeParse({ post_id: UUID_A }).success).toBe(false);
    expect(notifyStakeholderSchema.safeParse({ stakeholder_id: UUID_B }).success).toBe(false);
    expect(
      notifyStakeholderSchema.safeParse({ post_id: UUID_A, stakeholder_id: UUID_B }).success,
    ).toBe(true);
  });
});
