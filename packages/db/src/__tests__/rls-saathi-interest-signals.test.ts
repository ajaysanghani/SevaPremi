/**
 * Negative RLS tests for saathi_interest_signals (P2.7 Phase 1).
 *
 * Requires DATABASE_URL pointing at the SevaPremi-Test Supabase instance.
 * Skipped automatically in CI (no DATABASE_URL); run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

const INSUFFICIENT_PRIVILEGE = '42501';
const CHECK_VIOLATION = '23514';

// 15s per test: these run against the remote Test DB, where a cold pool +
// network latency can push individual cases past vitest's 5s default.
describe.skipIf(!DB)('RLS: saathi_interest_signals', { timeout: 15_000 }, () => {
  let sql: postgres.Sql;

  // Deterministic test UUIDs (won't collide with real data)
  const SIG_A = 'a7f00000-0000-0000-0000-000000000001';
  const USER_A = 'a7f00000-0000-0000-0000-000000000002';
  const EDITORIAL_UID = 'e0000000-0000-0000-0000-000000000001';

  beforeAll(async () => {
    sql = postgres(DB!);
    await sql`
      insert into public.saathi_interest_signals (
        id, name, phone, locality_text,
        time_3_to_6_months_confirmed, no_political_role_confirmed, charter_read_confirmed
      ) values (
        ${SIG_A}, 'RLS test seed', '+910000000000', 'Test Locality',
        true, true, true
      )
      on conflict (id) do nothing
    `;
  });

  afterAll(async () => {
    await sql`delete from public.saathi_interest_signals where id = ${SIG_A}`;
    await sql.end();
  });

  // T1 — anon CAN insert (this is by design; the form is public).
  // NB: no RETURNING — anon has INSERT but deliberately no SELECT grant
  // (20260612000001_db_audit_missing_grants.sql), and RETURNING requires
  // SELECT. The app path matches (supabase-js insert without .select()
  // sends Prefer: return=minimal).
  it('T1: anon CAN insert a valid interest signal', async () => {
    await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      await tx`
        insert into public.saathi_interest_signals (
          name, phone, locality_text,
          time_3_to_6_months_confirmed, no_political_role_confirmed, charter_read_confirmed
        ) values (
          'Anon test', '+910000000001', 'Anon locality',
          true, true, true
        )
      `;
    });
    // Verify + clean up as the privileged test connection (outside anon).
    const rows = await sql<{ id: string }[]>`
      delete from public.saathi_interest_signals
       where phone = '+910000000001' and name = 'Anon test'
      returning id
    `;
    expect(rows.length).toBe(1);
  });

  // T2 — INSERT must fail when any confirmation boolean is false
  it('T2: insert is rejected when time_3_to_6_months_confirmed = false', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.saathi_interest_signals (
            name, phone, locality_text,
            time_3_to_6_months_confirmed, no_political_role_confirmed, charter_read_confirmed
          ) values (
            'Should fail', '+910000000002', 'X',
            false, true, true
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(CHECK_VIOLATION);
  });

  // T3 — anon cannot SELECT (PII protection — hard rule 10)
  it('T3: anon cannot SELECT signals', async () => {
    let rowCount = 0;
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        const result = await tx<{ id: string }[]>`
          select id from public.saathi_interest_signals where id = ${SIG_A}
        `;
        rowCount = result.length;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    // RLS returns 0 rows rather than raising — assert empty result
    if (code) {
      expect(code).toBe(INSUFFICIENT_PRIVILEGE);
    } else {
      expect(rowCount).toBe(0);
    }
  });

  // T4 — non-editorial authenticated user cannot SELECT others' signals
  it('T4: non-editorial authenticated user cannot SELECT signals owned by others', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${USER_A}","role":"authenticated"}';
      `);
      return tx<{ id: string }[]>`
        select id from public.saathi_interest_signals where id = ${SIG_A}
      `;
    });
    expect(rows.length).toBe(0);
  });

  // T5 — anon cannot UPDATE. Denial arrives at the GRANT layer (42501 —
  // anon has no UPDATE grant at all), which is stricter than an RLS
  // zero-row result; accept either form of the hard deny.
  it('T5: anon cannot UPDATE a signal', async () => {
    let rowCount = 0;
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        const rows = await tx<{ id: string }[]>`
          update public.saathi_interest_signals
             set name = 'tampered'
           where id = ${SIG_A}
          returning id
        `;
        rowCount = rows.length;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    if (code) {
      expect(code).toBe(INSUFFICIENT_PRIVILEGE);
    } else {
      expect(rowCount).toBe(0);
    }
  });

  // T6 — anon cannot DELETE (same grant-layer denial as T5)
  it('T6: anon cannot DELETE a signal', async () => {
    let rowCount = 0;
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        const rows = await tx<{ id: string }[]>`
          delete from public.saathi_interest_signals
           where id = ${SIG_A}
          returning id
        `;
        rowCount = rows.length;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    if (code) {
      expect(code).toBe(INSUFFICIENT_PRIVILEGE);
    } else {
      expect(rowCount).toBe(0);
    }
  });

  // T7 — editorial CAN SELECT
  it('T7: editorial account can SELECT all signals', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${EDITORIAL_UID}","role":"authenticated"}';
      `);
      return tx<{ id: string; name: string }[]>`
        select id, name from public.saathi_interest_signals where id = ${SIG_A}
      `;
    });
    expect(rows[0]?.name).toBe('RLS test seed');
  });

  // T8 — why_text > 500 chars is rejected by CHECK
  it('T8: insert is rejected when why_text exceeds 500 chars', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.saathi_interest_signals (
            name, phone, locality_text, why_text,
            time_3_to_6_months_confirmed, no_political_role_confirmed, charter_read_confirmed
          ) values (
            'Long', '+910000000003', 'X', ${'x'.repeat(501)},
            true, true, true
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(CHECK_VIOLATION);
  });
});
