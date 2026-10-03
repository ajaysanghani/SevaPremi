/**
 * Unit-level validation tests for personas constraints and welcomeProfileInput.
 *
 * DB-level RLS + CHECK tests live in supabase/tests/profile_personas_rls_test.sql
 * and run via `supabase test db`.
 *
 * These tests verify the shared Zod validators enforce the same rules at the
 * application boundary so errors are caught before they reach the DB.
 */
import { describe, it, expect } from 'vitest';
import { PERSONA_KEYS, welcomeProfileInput } from '@sevapremi/validators';

describe('persona validator — mirrors DB CHECK constraint', () => {
  it('all 7 canonical SevaSaathi persona keys are defined', () => {
    expect(PERSONA_KEYS).toHaveLength(7);
    expect(PERSONA_KEYS).toContain('sevapremi');
    expect(PERSONA_KEYS).toContain('leader');
    expect(PERSONA_KEYS).toContain('expert');
    expect(PERSONA_KEYS).toContain('influencer');
    expect(PERSONA_KEYS).toContain('innovator');
    expect(PERSONA_KEYS).toContain('donor');
    expect(PERSONA_KEYS).toContain('connector');
  });
});

describe('welcomeProfileInput — onboarding schema (no personas required)', () => {
  it('empty input passes (all fields are optional)', () => {
    const result = welcomeProfileInput.safeParse({});
    expect(result.success).toBe(true);
  });

  it('valid categoryIds accepts an array of UUIDs', () => {
    const result = welcomeProfileInput.safeParse({
      categoryIds: ['12345678-1234-1234-1234-123456789012'],
    });
    expect(result.success).toBe(true);
  });

  it('categoryIds rejects non-UUID values', () => {
    const result = welcomeProfileInput.safeParse({ categoryIds: ['not-a-uuid'] });
    expect(result.success).toBe(false);
  });

  it('tagIds accepts an array of UUIDs', () => {
    const result = welcomeProfileInput.safeParse({
      tagIds: ['12345678-1234-1234-1234-123456789012'],
    });
    expect(result.success).toBe(true);
  });

  it('tagIds rejects non-UUID values', () => {
    const result = welcomeProfileInput.safeParse({ tagIds: ['not-a-uuid'] });
    expect(result.success).toBe(false);
  });

  it('optional primaryLocalityId accepts a valid UUID', () => {
    const result = welcomeProfileInput.safeParse({
      primaryLocalityId: '12345678-1234-1234-1234-123456789012',
    });
    expect(result.success).toBe(true);
  });

  it('primaryLocalityId rejects non-UUID strings', () => {
    const result = welcomeProfileInput.safeParse({ primaryLocalityId: 'not-a-uuid' });
    expect(result.success).toBe(false);
  });

  it('full valid input passes', () => {
    const result = welcomeProfileInput.safeParse({
      primaryLocalityId: '12345678-1234-1234-1234-123456789012',
      categoryIds: ['12345678-1234-1234-1234-123456789012'],
      tagIds: ['12345678-1234-1234-1234-123456789013'],
      tourCompletedAt: new Date().toISOString(),
    });
    expect(result.success).toBe(true);
  });

  it('accepts personas with a matching defaultPersona', () => {
    const result = welcomeProfileInput.safeParse({
      personas: ['sevapremi', 'leader'],
      defaultPersona: 'leader',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a defaultPersona not in personas', () => {
    const result = welcomeProfileInput.safeParse({
      personas: ['sevapremi'],
      defaultPersona: 'leader',
    });
    expect(result.success).toBe(false);
  });

  it('rejects an invalid persona key', () => {
    const result = welcomeProfileInput.safeParse({ personas: ['not-a-persona'] });
    expect(result.success).toBe(false);
  });
});
