/**
 * Negative RLS tests for feature_requests, feature_request_votes.
 *
 * Requires DATABASE_URL pointing at the SevaPremi-Test Supabase instance.
 * Skipped automatically in CI (no DATABASE_URL); run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

// ── helpers ──────────────────────────────────────────────────────────────────

// 42501 = insufficient_privilege (RLS blocked the operation)
const INSUFFICIENT_PRIVILEGE = '42501';
// 23505 = unique_violation (PK constraint)
const UNIQUE_VIOLATION = '23505';

/** Run SQL as the anon role (no auth.uid()). */
async function asSql(sql: postgres.Sql, role: 'anon' | 'authenticated', uid?: string) {
  return sql.unsafe(`
    set local role ${role};
    ${uid ? `set local "request.jwt.claims" = '{"sub":"${uid}","role":"authenticated"}';` : ''}
  `);
}

// ── test suite ────────────────────────────────────────────────────────────────

describe.skipIf(!DB)('RLS: feature_requests', () => {
  let sql: postgres.Sql;

  // Deterministic test UUIDs that will not collide with real data
  const FR_ID = '0ff00000-0000-0000-0000-000000000001';
  const USER_A = '0ff00000-0000-0000-0000-000000000002';
  const USER_B = '0ff00000-0000-0000-0000-000000000003';

  beforeAll(async () => {
    sql = postgres(DB!);

    // Seed a feature_request row via service-role (bypasses RLS)
    await sql`
      insert into public.feature_requests (id, title, body, locale, requester_id, status)
      values (
        ${FR_ID},
        'Test: RLS validation request',
        'This row exists only for RLS test assertions.',
        'en',
        null,
        'new'
      )
      on conflict (id) do nothing
    `;
  });

  afterAll(async () => {
    await sql`delete from public.feature_requests where id = ${FR_ID}`;
    await sql.end();
  });

  // T1 ─────────────────────────────────────────────────────────────────────────
  it('T1: anon cannot INSERT a feature_request', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.feature_requests (title, body, locale, requester_id)
          values ('Anon test', 'Should be blocked by RLS policy.', 'en', null)
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // T2 ─────────────────────────────────────────────────────────────────────────
  it("T2: authenticated user A cannot UPDATE user B's feature_request", async () => {
    // First, seed a row owned by user B via service-role
    const FR_B = '0ff00000-0000-0000-0000-000000000010';
    await sql`
      insert into public.feature_requests (id, title, body, locale, requester_id, status)
      values (${FR_B}, 'User B request', 'Body for B.', 'en', ${USER_B}, 'new')
      on conflict (id) do nothing
    `;

    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${USER_A}","role":"authenticated"}';
        `);
        await tx`
          update public.feature_requests
             set status = 'triaged'
           where id = ${FR_B}
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }

    // Assert BEFORE cleanup: if RLS threw, verify the code; if it silently
    // matched 0 rows, read the row and confirm status was not changed.
    if (code) {
      expect(code).toBe(INSUFFICIENT_PRIVILEGE);
    } else {
      const [row] = await sql<{ status: string }[]>`
        select status from public.feature_requests where id = ${FR_B}
      `;
      expect(row?.status).not.toBe('triaged');
    }

    await sql`delete from public.feature_requests where id = ${FR_B}`;
  });

  // T3 ─────────────────────────────────────────────────────────────────────────
  it('T3: anon cannot vote on a feature_request', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.feature_request_votes (feature_request_id, user_id)
          values (${FR_ID}, ${USER_A})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // T4 ─────────────────────────────────────────────────────────────────────────
  it('T4: authenticated user cannot vote twice for the same request (PK)', async () => {
    // Cast first vote via service-role
    await sql`
      insert into public.feature_request_votes (feature_request_id, user_id)
      values (${FR_ID}, ${USER_A})
      on conflict do nothing
    `;

    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${USER_A}","role":"authenticated"}';
        `);
        await tx`
          insert into public.feature_request_votes (feature_request_id, user_id)
          values (${FR_ID}, ${USER_A})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }

    // Cleanup
    await sql`
      delete from public.feature_request_votes
       where feature_request_id = ${FR_ID} and user_id = ${USER_A}
    `;

    expect(code).toBe(UNIQUE_VIOLATION);
  });

  // T5 ─────────────────────────────────────────────────────────────────────────
  it('T5: editorial account can update status', async () => {
    // editorial@sevapremi.com has deterministic UUID e0000000-...-0001
    const EDITORIAL_UID = 'e0000000-0000-0000-0000-000000000001';

    await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${EDITORIAL_UID}","role":"authenticated"}';
      `);
      await tx`
        update public.feature_requests
           set status = 'triaged'
         where id = ${FR_ID}
      `;
    });

    const [row] = await sql<{ status: string }[]>`
      select status from public.feature_requests where id = ${FR_ID}
    `;
    expect(row?.status).toBe('triaged');

    // Reset
    await sql`update public.feature_requests set status = 'new' where id = ${FR_ID}`;
  });
});
