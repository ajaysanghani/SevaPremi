import { describe, it, expect } from 'vitest';
import { usernameChangeSchema, displayNameSchema, RESERVED_USERNAMES } from './profile';

describe('usernameChangeSchema', () => {
  it('U1: accepts a valid username', () => {
    expect(usernameChangeSchema.safeParse({ username: 'ajaysanghani' }).success).toBe(true);
  });

  it('U2: accepts underscores and hyphens', () => {
    expect(usernameChangeSchema.safeParse({ username: 'seva_leader-1' }).success).toBe(true);
  });

  it('U3: rejects username shorter than 3 characters', () => {
    expect(usernameChangeSchema.safeParse({ username: 'ab' }).success).toBe(false);
  });

  it('U4: rejects username longer than 20 characters', () => {
    expect(usernameChangeSchema.safeParse({ username: 'a'.repeat(21) }).success).toBe(false);
  });

  it('U5: rejects spaces and special characters', () => {
    expect(usernameChangeSchema.safeParse({ username: 'bad name!' }).success).toBe(false);
  });

  it('U6: rejects every reserved username (case-insensitive)', () => {
    for (const reserved of RESERVED_USERNAMES) {
      const lower = usernameChangeSchema.safeParse({ username: reserved });
      const upper = usernameChangeSchema.safeParse({ username: reserved.toUpperCase() });
      // reserved words shorter than 3 chars fail on length first — still rejected
      expect(lower.success).toBe(false);
      expect(upper.success).toBe(false);
    }
  });

  it('U7: rejects "admin" specifically', () => {
    const result = usernameChangeSchema.safeParse({ username: 'admin' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.errors[0]?.message).toMatch(/reserved/i);
    }
  });

  it('U11: normalises mixed-case input to lowercase (canonical form)', () => {
    const result = usernameChangeSchema.safeParse({ username: 'AjaySanghani' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.username).toBe('ajaysanghani');
    }
  });
});

describe('displayNameSchema', () => {
  it('U8: accepts a valid display name', () => {
    expect(displayNameSchema.safeParse({ displayName: 'Ajay Sanghani' }).success).toBe(true);
  });

  it('U9: rejects empty string', () => {
    expect(displayNameSchema.safeParse({ displayName: '' }).success).toBe(false);
  });

  it('U10: rejects display name over 80 characters', () => {
    expect(displayNameSchema.safeParse({ displayName: 'a'.repeat(81) }).success).toBe(false);
  });
});
