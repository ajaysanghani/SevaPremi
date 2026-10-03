import { describe, it, expect } from 'vitest';
import { SMART_HUMAN_ROLES, SMART_HUMAN_INTENTS, smartHumanComposeSchema } from './smart-human';

const valid = {
  name: 'Asha Patil',
  role: 'parent' as const,
  place: 'Patdi',
  pilot: 'yes' as const,
  message: '',
};

describe('smart-human compose schema', () => {
  it('exposes the five visitor roles and two compose intents', () => {
    expect(SMART_HUMAN_ROLES).toEqual([
      'parent',
      'teacher',
      'community_leader',
      'youth_mentor',
      'ngo',
    ]);
    expect(SMART_HUMAN_INTENTS).toEqual(['workshop', 'suggestion']);
  });

  it('accepts a filled form and defaults the free-text line to empty', () => {
    const parsed = smartHumanComposeSchema.parse({
      name: valid.name,
      role: valid.role,
      place: valid.place,
      pilot: valid.pilot,
    });
    expect(parsed.message).toBe('');
    expect(parsed.name).toBe('Asha Patil');
  });

  it('trims surrounding whitespace', () => {
    const parsed = smartHumanComposeSchema.parse({ ...valid, name: '  Asha  ', place: ' Patdi ' });
    expect(parsed.name).toBe('Asha');
    expect(parsed.place).toBe('Patdi');
  });

  it('rejects an empty name', () => {
    const result = smartHumanComposeSchema.safeParse({ ...valid, name: '   ' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Please add your name.');
    }
  });

  it('rejects a name longer than 80 characters', () => {
    const result = smartHumanComposeSchema.safeParse({ ...valid, name: 'a'.repeat(81) });
    expect(result.success).toBe(false);
  });

  it('rejects an empty village / city', () => {
    expect(smartHumanComposeSchema.safeParse({ ...valid, place: '' }).success).toBe(false);
  });

  it('rejects an unknown role and a non yes/no pilot answer', () => {
    expect(smartHumanComposeSchema.safeParse({ ...valid, role: 'grandparent' }).success).toBe(
      false,
    );
    expect(smartHumanComposeSchema.safeParse({ ...valid, pilot: 'maybe' }).success).toBe(false);
  });

  it('rejects a free-text line longer than 400 characters', () => {
    expect(smartHumanComposeSchema.safeParse({ ...valid, message: 'x'.repeat(401) }).success).toBe(
      false,
    );
  });
});
