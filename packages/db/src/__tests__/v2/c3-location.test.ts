/**
 * RLS negative tests · Cluster 3 · Location
 * NT coverage: anon write denied, auth write denied (editorial only).
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

describe.skipIf(!DB)('RLS · Cluster 3 · Location', () => {
  let sql: postgres.Sql;

  beforeAll(() => {
    sql = postgres(DB!);
  });

  afterAll(async () => {
    await sql.end();
  });

  it('NT-3a: anon cannot INSERT into localities', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.localities (slug, layer, name)
                 values ('test-loc', 'city', 'Test City')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-3b: authenticated (non-editorial) cannot INSERT into localities', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        await tx`insert into public.localities (slug, layer, name)
                 values ('test-loc-2', 'district', 'Test District')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-3c: anon cannot INSERT into planning_regions', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.planning_regions (slug, name)
                 values ('ncr', 'National Capital Region')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-3d: anon can SELECT localities (public read)', async () => {
    // Public read should succeed — verifies RLS allows anon SELECT
    let succeeded = false;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`select count(*) from public.localities`;
        succeeded = true;
      });
    } catch {
      succeeded = false;
    }
    expect(succeeded).toBe(true);
  });

  it('NT-3e: anon cannot INSERT into locality_disambiguations', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.locality_disambiguations (short_slug, resolution)
                 values ('pune', 'disambiguate')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});
