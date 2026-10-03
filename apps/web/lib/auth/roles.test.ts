import { describe, it, expect, vi } from 'vitest';
import { canAccessAdminUnit, getMyPlatformRoles, isContentAdmin, isSuperAdmin } from './roles';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_ID = '22222222-2222-4222-8222-222222222222';

function makeRpcClient(result: boolean | null, error?: object) {
  return {
    rpc: vi.fn().mockResolvedValue({ data: result, error: error ?? null }),
    from: vi.fn(),
  };
}

// getMyPlatformRoles ends its chain on .is(); the boolean gates end on .limit().
function makeQueryClient(rows: { role: string }[] | null, error?: object) {
  const chain = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    is: vi.fn().mockResolvedValue({ data: rows, error: error ?? null }),
  };
  return { from: vi.fn().mockReturnValue(chain), chain };
}

function makeGateClient(rows: { role: string }[] | null, error?: object) {
  const chain = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    is: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue({ data: rows, error: error ?? null }),
  };
  return { from: vi.fn().mockReturnValue(chain), chain };
}

describe('canAccessAdminUnit', () => {
  it('returns true when rpc returns true', async () => {
    const client = makeRpcClient(true);
    expect(await canAccessAdminUnit(client as any, 'saathi')).toBe(true);
    expect(client.rpc).toHaveBeenCalledWith('is_unit_admin', { p_unit_slug: 'saathi' });
  });

  it('returns false when rpc returns false', async () => {
    const client = makeRpcClient(false);
    expect(await canAccessAdminUnit(client as any, 'saathi')).toBe(false);
  });

  it('returns false on rpc error', async () => {
    const client = makeRpcClient(null, { message: 'rpc failed', code: '42501' });
    expect(await canAccessAdminUnit(client as any, 'saathi')).toBe(false);
  });

  it('passes the unit slug as p_unit_slug', async () => {
    const client = makeRpcClient(true);
    await canAccessAdminUnit(client as any, 'milan');
    expect(client.rpc).toHaveBeenCalledWith('is_unit_admin', { p_unit_slug: 'milan' });
  });
});

describe('getMyPlatformRoles', () => {
  it('returns empty array when no active roles', async () => {
    const client = makeQueryClient([]);
    expect(await getMyPlatformRoles(client as any, USER_ID)).toEqual([]);
  });

  it('returns role strings for each active row', async () => {
    const client = makeQueryClient([{ role: 'super_admin' }, { role: 'unit_admin_saathi' }]);
    const result = await getMyPlatformRoles(client as any, USER_ID);
    expect(result).toContain('super_admin');
    expect(result).toContain('unit_admin_saathi');
  });

  it('handles null data gracefully', async () => {
    const client = makeQueryClient(null);
    expect(await getMyPlatformRoles(client as any, USER_ID)).toEqual([]);
  });

  // platform_roles_select RLS is `user_id = auth.uid() or is_super_admin()`, so it
  // hands a super_admin every row in the table. Without this filter the helper
  // would report the union of every user's roles back to a super_admin caller.
  it('scopes the query to the given user', async () => {
    const client = makeQueryClient([{ role: 'super_admin' }]);
    await getMyPlatformRoles(client as any, USER_ID);
    expect(client.from).toHaveBeenCalledWith('platform_roles');
    expect(client.chain.eq).toHaveBeenCalledWith('user_id', USER_ID);
  });

  it('filters out revoked rows', async () => {
    const client = makeQueryClient([{ role: 'super_admin' }]);
    await getMyPlatformRoles(client as any, USER_ID);
    expect(client.chain.is).toHaveBeenCalledWith('revoked_at', null);
  });

  it('returns empty on query error (fails closed)', async () => {
    const client = makeQueryClient([{ role: 'super_admin' }], {
      message: 'permission denied',
      code: '42501',
    });
    expect(await getMyPlatformRoles(client as any, USER_ID)).toEqual([]);
  });

  it('returns empty without querying when there is no user id', async () => {
    const client = makeQueryClient([{ role: 'super_admin' }]);
    expect(await getMyPlatformRoles(client as any, null)).toEqual([]);
    expect(await getMyPlatformRoles(client as any, undefined)).toEqual([]);
    expect(client.from).not.toHaveBeenCalled();
  });
});

describe('isSuperAdmin', () => {
  it('returns true when an active super_admin row exists', async () => {
    const client = makeGateClient([{ role: 'super_admin' }]);
    expect(await isSuperAdmin(client as any, USER_ID)).toBe(true);
  });

  it('returns false when the user holds no super_admin row', async () => {
    const client = makeGateClient([]);
    expect(await isSuperAdmin(client as any, USER_ID)).toBe(false);
  });

  it('handles null data gracefully', async () => {
    const client = makeGateClient(null);
    expect(await isSuperAdmin(client as any, USER_ID)).toBe(false);
  });

  // The .eq('user_id', …) is the gate, not RLS — see the note in roles.ts.
  it('scopes the query to the given user and role', async () => {
    const client = makeGateClient([{ role: 'super_admin' }]);
    await isSuperAdmin(client as any, USER_ID);
    expect(client.from).toHaveBeenCalledWith('platform_roles');
    expect(client.chain.eq).toHaveBeenCalledWith('user_id', USER_ID);
    expect(client.chain.eq).toHaveBeenCalledWith('role', 'super_admin');
  });

  it('scopes to whichever user id it is given, not the session', async () => {
    const client = makeGateClient([{ role: 'super_admin' }]);
    await isSuperAdmin(client as any, OTHER_ID);
    expect(client.chain.eq).toHaveBeenCalledWith('user_id', OTHER_ID);
  });

  it('filters out revoked rows', async () => {
    const client = makeGateClient([{ role: 'super_admin' }]);
    await isSuperAdmin(client as any, USER_ID);
    expect(client.chain.is).toHaveBeenCalledWith('revoked_at', null);
  });

  // Rows that would otherwise grant + an error must still deny: the helper has to
  // branch on `error`, not merely inherit a null `data`.
  it('returns false on query error (fails closed)', async () => {
    const client = makeGateClient([{ role: 'super_admin' }], {
      message: 'permission denied',
      code: '42501',
    });
    expect(await isSuperAdmin(client as any, USER_ID)).toBe(false);
  });

  it('returns false without querying when there is no user id', async () => {
    const client = makeGateClient([{ role: 'super_admin' }]);
    expect(await isSuperAdmin(client as any, null)).toBe(false);
    expect(await isSuperAdmin(client as any, undefined)).toBe(false);
    expect(client.from).not.toHaveBeenCalled();
  });
});

describe('isContentAdmin', () => {
  it('returns true for an active content_admin row', async () => {
    const client = makeGateClient([{ role: 'content_admin' }]);
    expect(await isContentAdmin(client as any, USER_ID)).toBe(true);
  });

  // super_admin is a superset of content_admin — mirrors the SQL is_content_admin().
  it('returns true for a super_admin row', async () => {
    const client = makeGateClient([{ role: 'super_admin' }]);
    expect(await isContentAdmin(client as any, USER_ID)).toBe(true);
  });

  it('asks for both super_admin and content_admin', async () => {
    const client = makeGateClient([{ role: 'content_admin' }]);
    await isContentAdmin(client as any, USER_ID);
    expect(client.chain.in).toHaveBeenCalledWith('role', ['super_admin', 'content_admin']);
  });

  it('returns false when the user holds neither role', async () => {
    const client = makeGateClient([]);
    expect(await isContentAdmin(client as any, USER_ID)).toBe(false);
  });

  it('handles null data gracefully', async () => {
    const client = makeGateClient(null);
    expect(await isContentAdmin(client as any, USER_ID)).toBe(false);
  });

  // The .eq('user_id', …) is the gate, not RLS — see the note in roles.ts.
  it('scopes the query to the given user', async () => {
    const client = makeGateClient([{ role: 'content_admin' }]);
    await isContentAdmin(client as any, USER_ID);
    expect(client.from).toHaveBeenCalledWith('platform_roles');
    expect(client.chain.eq).toHaveBeenCalledWith('user_id', USER_ID);
  });

  it('scopes to whichever user id it is given, not the session', async () => {
    const client = makeGateClient([{ role: 'content_admin' }]);
    await isContentAdmin(client as any, OTHER_ID);
    expect(client.chain.eq).toHaveBeenCalledWith('user_id', OTHER_ID);
  });

  it('filters out revoked rows', async () => {
    const client = makeGateClient([{ role: 'content_admin' }]);
    await isContentAdmin(client as any, USER_ID);
    expect(client.chain.is).toHaveBeenCalledWith('revoked_at', null);
  });

  // Rows that would otherwise grant + an error must still deny: the helper has to
  // branch on `error`, not merely inherit a null `data`.
  it('returns false on query error (fails closed)', async () => {
    const client = makeGateClient([{ role: 'content_admin' }], {
      message: 'permission denied',
      code: '42501',
    });
    expect(await isContentAdmin(client as any, USER_ID)).toBe(false);
  });

  it('returns false without querying when there is no user id', async () => {
    const client = makeGateClient([{ role: 'content_admin' }]);
    expect(await isContentAdmin(client as any, null)).toBe(false);
    expect(await isContentAdmin(client as any, undefined)).toBe(false);
    expect(client.from).not.toHaveBeenCalled();
  });
});
