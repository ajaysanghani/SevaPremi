/**
 * RLS negative tests · P3.0 · Unit admin helpers + Council scaffold
 *
 * NT coverage:
 *   NT-A: non-super_admin cannot INSERT governance_bodies
 *   NT-B: anon cannot INSERT governance_bodies
 *   NT-C: non-super_admin cannot INSERT council_seats
 *   NT-D: anon cannot INSERT council_seats
 *   NT-E: non-super_admin cannot INSERT platform_roles with unit_admin role
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

describe.skipIf(!DB)('RLS · P3.0 · Unit admin helpers + Council scaffold', () => {
  let sql: postgres.Sql;

  beforeAll(() => {
    sql = postgres(DB!);
  });

  afterAll(async () => {
    await sql.end();
  });

  // -------------------------------------------------------------------------
  // governance_bodies
  // -------------------------------------------------------------------------
  it('NT-A: non-super_admin authenticated user cannot INSERT governance_bodies', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000099"}', true)`,
        );
        await tx`insert into public.governance_bodies (slug, name, scope)
                 values ('test-state-council', 'Test State Council', 'state')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-B: anon cannot INSERT governance_bodies', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.governance_bodies (slug, name, scope)
                 values ('anon-council', 'Anon Council', 'india')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  // -------------------------------------------------------------------------
  // council_seats
  // -------------------------------------------------------------------------
  it('NT-C: non-super_admin cannot INSERT council_seats', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000099"}', true)`,
        );
        await tx`insert into public.council_seats
                   (governance_body_id, user_id, role)
                 values (gen_random_uuid(), '00000000-0000-0000-0000-000000000099', 'member')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-D: anon cannot INSERT council_seats', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.council_seats
                   (governance_body_id, user_id, role)
                 values (gen_random_uuid(), gen_random_uuid(), 'observer')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  // -------------------------------------------------------------------------
  // platform_roles — unit_admin_ pattern validation
  // -------------------------------------------------------------------------
  it('NT-E: non-super_admin cannot INSERT a unit_admin_saathi platform_role', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000099"}', true)`,
        );
        await tx`insert into public.platform_roles (user_id, role, granted_by)
                 values ('00000000-0000-0000-0000-000000000099', 'unit_admin_saathi',
                         '00000000-0000-0000-0000-000000000099')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});
