import { describe, it, expect } from 'vitest';
import { blueprintInnovatorInput } from './blueprint-innovator';

describe('blueprintInnovatorInput', () => {
  it('accepts a valid UUID', () => {
    const result = blueprintInnovatorInput.safeParse({
      innovator_profile_id: '12345678-1234-1234-1234-123456789abc',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a non-UUID string', () => {
    const result = blueprintInnovatorInput.safeParse({ innovator_profile_id: 'not-a-uuid' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path.includes('innovator_profile_id'))).toBe(true);
    }
  });

  it('rejects missing innovator_profile_id', () => {
    const result = blueprintInnovatorInput.safeParse({});
    expect(result.success).toBe(false);
  });
});
