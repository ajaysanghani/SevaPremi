/**
 * Negative RLS test for stakeholders.
 *
 * Verifies the existing P1.5 RLS policies still hold after the P2.9
 * CSV-import schema extension (20260507000010_stakeholders_csv_import.sql).
 *
 * Requires DATABASE_URL pointing at the SevaPremi-Test Supabase instance.
 * Skipped automatically in CI (no DATABASE_URL); run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

// 42501 = insufficient_privilege (RLS blocked the operation)
const INSUFFICIENT_PRIVILEGE = '42501';
// 23514 = check_violation (CHECK constraint failure)
const CHECK_VIOLATION = '23514';

describe.skipIf(!DB)('RLS: stakeholders (post-CSV-import schema)', () => {
  let sql: postgres.Sql;

  beforeAll(() => {
    sql = postgres(DB!);
  });

  afterAll(async () => {
    await sql.end();
  });

  // T1 ─────────────────────────────────────────────────────────────────────────
  it('T1: anon cannot INSERT into stakeholders', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.stakeholders (
            slug, name, role, jurisdiction_scope, jurisdiction_value,
            category, source, created_by
          ) values (
            'rls-test-anon-block',
            'RLS Test — anon should not insert this',
            'ngo',
            'national',
            'all-India',
            'D',
            'rls-test',
            'e0000000-0000-0000-0000-000000000001'
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // T2 ─────────────────────────────────────────────────────────────────────────
  it('T2: anon cannot UPDATE a verified stakeholder', async () => {
    // Seed a verified row via service-role (bypasses RLS).
    const ID = 'aff00000-0000-0000-0000-000000000201';
    await sql`
      insert into public.stakeholders (
        id, slug, name, role,
        jurisdiction_scope, jurisdiction_value, category, source,
        verified, verified_by, verified_at, created_by
      ) values (
        ${ID}, 'rls-test-update-target', 'RLS Update Target', 'ngo',
        'national', 'all-India', 'D', 'rls-test',
        true, 'e0000000-0000-0000-0000-000000000001', now(),
        'e0000000-0000-0000-0000-000000000001'
      )
      on conflict (id) do nothing
    `;

    let code: string | undefined;
    let didUpdate = false;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        const updated = await tx`
          update public.stakeholders
             set name = 'should not happen'
           where id = ${ID}
          returning id
        `;
        didUpdate = updated.length > 0;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }

    // Either the update was rejected outright (42501) or it silently matched
    // zero rows because the RLS USING-clause filtered them out.
    if (code) {
      expect(code).toBe(INSUFFICIENT_PRIVILEGE);
    } else {
      expect(didUpdate).toBe(false);
      const [row] = await sql<{ name: string }[]>`
        select name from public.stakeholders where id = ${ID}
      `;
      expect(row?.name).toBe('RLS Update Target');
    }

    await sql`delete from public.stakeholders where id = ${ID}`;
  });

  // T3 ─────────────────────────────────────────────────────────────────────────
  it('T3: jurisdiction_scope CHECK rejects values outside the new 11-value enum', async () => {
    let code: string | undefined;
    try {
      await sql`
        insert into public.stakeholders (
          slug, name, role, jurisdiction_scope, jurisdiction_value,
          category, source, created_by
        ) values (
          'rls-test-bad-scope',
          'RLS Scope-CHECK Probe',
          'ngo',
          'galactic',
          'milky-way',
          'J',
          'rls-test',
          'e0000000-0000-0000-0000-000000000001'
        )
      `;
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(CHECK_VIOLATION);
  });
});
