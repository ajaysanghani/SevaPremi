import { describe, it, expect } from 'vitest';
import {
  GrantableRoleSchema,
  GrantPlatformRoleSchema,
  RevokePlatformRoleSchema,
} from './c2-authority';

const USER = '00000000-0000-0000-0000-000000000001';

describe('GrantableRoleSchema', () => {
  it('accepts every base platform role incl. super_admin and steward', () => {
    for (const r of [
      'super_admin',
      'content_admin',
      'moderator',
      'limits_admin',
      'saathi_admin',
      'verifier',
      'steward',
    ]) {
      expect(GrantableRoleSchema.safeParse(r).success).toBe(true);
    }
  });

  it('accepts unit_admin_<slug> for known units', () => {
    expect(GrantableRoleSchema.safeParse('unit_admin_sevashop').success).toBe(true);
    expect(GrantableRoleSchema.safeParse('unit_admin_saathi').success).toBe(true);
  });

  it('rejects unknown roles and unknown unit slugs', () => {
    expect(GrantableRoleSchema.safeParse('root').success).toBe(false);
    expect(GrantableRoleSchema.safeParse('unit_admin_').success).toBe(false);
    expect(GrantableRoleSchema.safeParse('unit_admin_finance').success).toBe(false);
  });
});

describe('GrantPlatformRoleSchema', () => {
  it('parses a minimal valid grant', () => {
    const r = GrantPlatformRoleSchema.safeParse({ userId: USER, role: 'moderator' });
    expect(r.success).toBe(true);
  });

  it('parses a verifier grant with a category scope', () => {
    const r = GrantPlatformRoleSchema.safeParse({
      userId: USER,
      role: 'verifier',
      scopeCategory: 'health',
    });
    expect(r.success).toBe(true);
  });

  it('rejects a non-uuid userId', () => {
    expect(GrantPlatformRoleSchema.safeParse({ userId: 'nope', role: 'moderator' }).success).toBe(
      false,
    );
  });

  it('rejects an invalid role', () => {
    expect(GrantPlatformRoleSchema.safeParse({ userId: USER, role: 'wizard' }).success).toBe(false);
  });
});

describe('RevokePlatformRoleSchema', () => {
  it('requires a uuid roleId', () => {
    expect(RevokePlatformRoleSchema.safeParse({ roleId: USER }).success).toBe(true);
    expect(RevokePlatformRoleSchema.safeParse({ roleId: 'x' }).success).toBe(false);
  });
});
