/**
 * Negative RLS tests for hub_interest_signals (P4.6 Slice B, ADR 021).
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
describe.skipIf(!DB)('RLS: hub_interest_signals', { timeout: 15_000 }, () => {
  let sql: postgres.Sql;

  // Deterministic test UUIDs (won't collide with real data)
  const SIG_A = 'b8f00000-0000-0000-0000-000000000001';
  const USER_A = 'b8f00000-0000-0000-0000-000000000002';
  const EDITORIAL_UID = 'e0000000-0000-0000-0000-000000000001';

  beforeAll(async () => {
    sql = postgres(DB!);
    await sql`
      insert into public.hub_interest_signals (
        id, org_type, org_name, contact_name, phone, locality_text,
        contact_consent_confirmed
      ) values (
        ${SIG_A}, 'academic', 'RLS Test College', 'RLS test seed',
        '+910000000000', 'Test Locality', true
      )
      on conflict (id) do nothing
    `;
  });

  afterAll(async () => {
    await sql`delete from public.hub_interest_signals where id = ${SIG_A}`;
    await sql.end();
  });

  // T1 — anon CAN insert (this is by design; the form is public).
  // NB: no RETURNING — anon has INSERT but deliberately no SELECT grant, and
  // RETURNING requires SELECT. The app path matches (supabase-js insert
  // without .select() sends Prefer: return=minimal).
  it('T1: anon CAN insert a valid interest signal', async () => {
    await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      await tx`
        insert into public.hub_interest_signals (
          org_type, org_name, contact_name, phone, locality_text,
          contact_consent_confirmed
        ) values (
          'corporate', 'Anon Test Pvt Ltd', 'Anon test', '+910000000001',
          'Anon locality', true
        )
      `;
    });
    // Verify + clean up as the privileged test connection (outside anon).
    const rows = await sql<{ id: string }[]>`
      delete from public.hub_interest_signals
       where phone = '+910000000001' and org_name = 'Anon Test Pvt Ltd'
      returning id
    `;
    expect(rows.length).toBe(1);
  });

  // T2 — INSERT must fail when consent is false
  it('T2: insert is rejected when contact_consent_confirmed = false', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.hub_interest_signals (
            org_type, org_name, contact_name, phone, locality_text,
            contact_consent_confirmed
          ) values (
            'ngo', 'Should Fail Org', 'Should fail', '+910000000002', 'X', false
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(CHECK_VIOLATION);
  });

  // T3 — INSERT must fail for an org_type outside the CHECK set
  it('T3: insert is rejected for an unknown org_type', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.hub_interest_signals (
            org_type, org_name, contact_name, phone, locality_text,
            contact_consent_confirmed
          ) values (
            'cooperative', 'Bad Type Org', 'Bad type', '+910000000003', 'X', true
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(CHECK_VIOLATION);
  });

  // T4 — anon cannot SELECT (PII protection — hard rule 10)
  it('T4: anon cannot SELECT signals', async () => {
    let rowCount = 0;
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        const result = await tx<{ id: string }[]>`
          select id from public.hub_interest_signals where id = ${SIG_A}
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

  // T5 — non-editorial authenticated user cannot SELECT others' signals
  it('T5: non-editorial authenticated user cannot SELECT signals owned by others', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${USER_A}","role":"authenticated"}';
      `);
      return tx<{ id: string }[]>`
        select id from public.hub_interest_signals where id = ${SIG_A}
      `;
    });
    expect(rows.length).toBe(0);
  });

  // T6 — anon cannot UPDATE. Denial arrives at the GRANT layer (42501 —
  // anon has no UPDATE grant at all), which is stricter than an RLS
  // zero-row result; accept either form of the hard deny.
  it('T6: anon cannot UPDATE a signal', async () => {
    let rowCount = 0;
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        const rows = await tx<{ id: string }[]>`
          update public.hub_interest_signals
             set contact_name = 'tampered'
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

  // T7 — anon cannot DELETE (same grant-layer denial as T6)
  it('T7: anon cannot DELETE a signal', async () => {
    let rowCount = 0;
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        const rows = await tx<{ id: string }[]>`
          delete from public.hub_interest_signals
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

  // T8 — editorial CAN SELECT
  it('T8: editorial account can SELECT all signals', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${EDITORIAL_UID}","role":"authenticated"}';
      `);
      return tx<{ id: string; contact_name: string }[]>`
        select id, contact_name from public.hub_interest_signals where id = ${SIG_A}
      `;
    });
    expect(rows[0]?.contact_name).toBe('RLS test seed');
  });

  // T9 — safe view: editorial sees REDACTED phone/email (hard rule 10)
  it('T9: editorial reads via hub_interest_signals_safe get redacted contact', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${EDITORIAL_UID}","role":"authenticated"}';
      `);
      return tx<{ id: string; org_name: string; phone: string }[]>`
        select id, org_name, phone from public.hub_interest_signals_safe where id = ${SIG_A}
      `;
    });
    expect(rows[0]?.org_name).toBe('RLS Test College');
    // redact_phone('+910000000000') -> '***00' — raw number must not appear
    expect(rows[0]?.phone).toBe('***00');
  });

  // T10 — safe view inherits base RLS: anon still sees nothing
  it('T10: anon cannot SELECT via the safe view either', async () => {
    let rowCount = 0;
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        const result = await tx<{ id: string }[]>`
          select id from public.hub_interest_signals_safe where id = ${SIG_A}
        `;
        rowCount = result.length;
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

  // T11 — why_text > 500 chars is rejected by CHECK
  it('T11: insert is rejected when why_text exceeds 500 chars', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.hub_interest_signals (
            org_type, org_name, contact_name, phone, locality_text, why_text,
            contact_consent_confirmed
          ) values (
            'startup', 'Long Org', 'Long', '+910000000004', 'X', ${'x'.repeat(501)},
            true
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(CHECK_VIOLATION);
  });
});
