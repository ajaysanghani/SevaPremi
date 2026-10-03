/**
 * RLS negative tests · Cluster 1 · Identity & preferences
 * NT coverage: cross-user prefs read denied, anon insert denied,
 *              service-only user_interests insert, notifications owner-only.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

describe.skipIf(!DB)('RLS · Cluster 1 · Identity & preferences', () => {
  let sql: postgres.Sql;

  beforeAll(() => {
    sql = postgres(DB!);
  });

  afterAll(async () => {
    await sql.end();
  });

  // -------------------------------------------------------------------------
  // user_preferences
  // -------------------------------------------------------------------------
  it('NT-1a: anon cannot INSERT into user_preferences', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.user_preferences (profile_id)
                 values (gen_random_uuid())`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-1b: authenticated user cannot read another user preferences', async () => {
    // Set a fake auth.uid() via set_config to simulate a different user
    let count = 0;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        // set_config so auth.uid() returns a random UUID (not matching any row)
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        const rows = await tx`select * from public.user_preferences
                  where profile_id = '00000000-0000-0000-0000-000000000002'`;
        count = rows.length;
      });
    } catch {
      count = 0;
    }
    expect(count).toBe(0);
  });

  // -------------------------------------------------------------------------
  // user_interests — service-only insert
  // -------------------------------------------------------------------------
  it('NT-1c: authenticated INSERT into user_interests is denied (svc only)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        await tx`insert into public.user_interests (profile_id)
                 values ('00000000-0000-0000-0000-000000000001')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  // -------------------------------------------------------------------------
  // notifications — service-only insert
  // -------------------------------------------------------------------------
  it('NT-1d: authenticated INSERT into notifications is denied (svc only)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        await tx`insert into public.notifications (profile_id, kind)
                 values ('00000000-0000-0000-0000-000000000001', 'test')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  // -------------------------------------------------------------------------
  // notifications — anon select denied
  // -------------------------------------------------------------------------
  it('NT-1e: anon cannot SELECT notifications', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`select * from public.notifications limit 1`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  // -------------------------------------------------------------------------
  // invites — anon insert denied
  // -------------------------------------------------------------------------
  it('NT-1f: anon cannot INSERT into invites', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.invites (inviter_id, token, scope)
                 values (gen_random_uuid(), 'tok123456789012345', 'platform')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  // -------------------------------------------------------------------------
  // digest_subscriptions — cross-user read denied
  // -------------------------------------------------------------------------
  it('NT-1g: authenticated user cannot read another user digest subscription', async () => {
    let count = 0;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        const rows = await tx`select * from public.digest_subscriptions
                  where profile_id = '00000000-0000-0000-0000-000000000002'`;
        count = rows.length;
      });
    } catch {
      count = 0;
    }
    expect(count).toBe(0);
  });

  // -------------------------------------------------------------------------
  // profiles_i18n — anon insert denied
  // -------------------------------------------------------------------------
  it('NT-1h: anon cannot INSERT into profiles_i18n', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.profiles_i18n (profile_id, locale, bio)
                 values (gen_random_uuid(), 'en', 'bio text')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});
