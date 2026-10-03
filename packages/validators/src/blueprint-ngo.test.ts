import { describe, it, expect } from 'vitest';
import { blueprintNgoOptionInput } from './blueprint-ngo';

describe('blueprintNgoOptionInput', () => {
  it('accepts a valid UUID', () => {
    const result = blueprintNgoOptionInput.safeParse({
      stakeholder_id: '12345678-1234-1234-1234-123456789abc',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a non-UUID string', () => {
    const result = blueprintNgoOptionInput.safeParse({ stakeholder_id: 'not-a-uuid' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path.includes('stakeholder_id'))).toBe(true);
    }
  });

  it('rejects missing stakeholder_id', () => {
    const result = blueprintNgoOptionInput.safeParse({});
    expect(result.success).toBe(false);
  });
});
