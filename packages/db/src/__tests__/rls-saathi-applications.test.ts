/**
 * Negative RLS tests for saathi_applications (P2.7.2 PR 1).
 *
 * Skipped automatically in CI without DATABASE_URL; run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Covers:
 *   T1  — anon INSERT is blocked (auth required)
 *   T2  — authenticated user inserts their own application (happy path)
 *   T3  — INSERT with applicant_user_id ≠ auth.uid() is blocked
 *   T4  — INSERT with status ≠ 'submitted' is blocked
 *   T5  — INSERT with mentor_user_id pre-populated is blocked
 *   T6  — anon SELECT returns 0 rows
 *   T7  — non-owner authenticated user cannot SELECT someone else's application
 *   T8  — owner can SELECT their own application
 *   T9  — owner can flip status to 'withdrawn' on their own row
 *   T10 — non-owner cannot flip status to 'withdrawn' on someone else's row
 *   T11 — owner cannot flip status to 'approved' (admin-only path)
 *   T12 — immutability trigger blocks edits to legal_full_name after insert
 *   T13 — DELETE is blocked for everybody (no DELETE policy)
 *   T14 — second active application by the same user violates the partial unique index
 *   T15 — CHECK rejects video_intro_url that is not on a known host
 *   T16 — CHECK rejects aadhaar_last4 that is not 4 digits
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

const INSUFFICIENT_PRIVILEGE = '42501';
const CHECK_VIOLATION = '23514';
const UNIQUE_VIOLATION = '23505';
const RAISE_EXCEPTION = 'P0001';

describe.skipIf(!DB)('RLS: saathi_applications', () => {
  let sql: postgres.Sql;

  // Deterministic UUIDs (won't collide with real data)
  const USER_OWNER = 'a8000000-0000-0000-0000-000000000001';
  const USER_OTHER = 'a8000000-0000-0000-0000-000000000002';
  const APP_ID = 'a8000000-0000-0000-0000-000000000010';
  const APP_ID_2 = 'a8000000-0000-0000-0000-000000000011';

  const baseInsert = {
    id: APP_ID,
    applicant_user_id: USER_OWNER,
    legal_full_name: 'RLS Test User',
    phone: '+910000000000',
    email: 'rls-test@test.local',
    aadhaar_last4: '1234',
    aadhaar_card_image_path: `saathi/${USER_OWNER}/0/aadhaar.pdf`,
    photo_path: `saathi/${USER_OWNER}/0/photo.jpg`,
    video_intro_url: 'https://drive.google.com/file/d/abc/view',
    proposed_duration_months: 3,
    proposed_hours_per_week: 20,
    key_skills: ['testing'],
    locality_text: 'Test Locality',
    why_text:
      'I want to apply because we have plenty of work to do in our locality and this fellowship gives me a structured way to do it.',
    charter_read_confirmed: true,
    no_political_role_confirmed: true,
    age_18_plus_confirmed: true,
  };

  beforeAll(async () => {
    sql = postgres(DB!);
    // Ensure profiles rows exist (FK target)
    await sql`
      insert into auth.users (id, email, raw_user_meta_data) values
        (${USER_OWNER}, 'rls-saathi-app-owner@test.local', '{"username":"sa_owner"}'::jsonb),
        (${USER_OTHER}, 'rls-saathi-app-other@test.local', '{"username":"sa_other"}'::jsonb)
      on conflict (id) do nothing
    `;
    // Clean any prior test rows
    await sql`delete from public.saathi_applications where id in (${APP_ID}, ${APP_ID_2})`;
  });

  afterAll(async () => {
    await sql`delete from public.saathi_applications where id in (${APP_ID}, ${APP_ID_2})`;
    await sql.end();
  });

  // ── T1 ────────────────────────────────────────────────────────────────
  it('T1: anon INSERT is blocked (auth required)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.saathi_applications ${sql(baseInsert)}
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // ── T2 ────────────────────────────────────────────────────────────────
  it('T2: authenticated user can INSERT their own application', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${USER_OWNER}","role":"authenticated"}';
      `);
      return tx<{ id: string }[]>`
        insert into public.saathi_applications ${sql(baseInsert)}
        returning id
      `;
    });
    expect(rows[0]?.id).toBe(APP_ID);
  });

  // ── T3 ────────────────────────────────────────────────────────────────
  it('T3: INSERT with applicant_user_id ≠ auth.uid() is blocked', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${USER_OTHER}","role":"authenticated"}';
        `);
        await tx`
          insert into public.saathi_applications ${sql({
            ...baseInsert,
            id: APP_ID_2,
            applicant_user_id: USER_OWNER,
          })}
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // ── T4 ────────────────────────────────────────────────────────────────
  it('T4: INSERT with status=under_review is blocked by RLS WITH CHECK', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${USER_OTHER}","role":"authenticated"}';
        `);
        await tx`
          insert into public.saathi_applications ${sql({
            ...baseInsert,
            id: APP_ID_2,
            applicant_user_id: USER_OTHER,
            status: 'under_review',
          })}
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // ── T5 ────────────────────────────────────────────────────────────────
  it('T5: INSERT with mentor_user_id pre-populated is blocked', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${USER_OTHER}","role":"authenticated"}';
        `);
        await tx`
          insert into public.saathi_applications ${sql({
            ...baseInsert,
            id: APP_ID_2,
            applicant_user_id: USER_OTHER,
            mentor_user_id: USER_OWNER,
          })}
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // ── T6 ────────────────────────────────────────────────────────────────
  it('T6: anon SELECT returns 0 rows', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      return tx<{ id: string }[]>`
        select id from public.saathi_applications where id = ${APP_ID}
      `;
    });
    expect(rows.length).toBe(0);
  });

  // ── T7 ────────────────────────────────────────────────────────────────
  it("T7: non-owner authenticated user cannot SELECT someone else's application", async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${USER_OTHER}","role":"authenticated"}';
      `);
      return tx<{ id: string }[]>`
        select id from public.saathi_applications where id = ${APP_ID}
      `;
    });
    expect(rows.length).toBe(0);
  });

  // ── T8 ────────────────────────────────────────────────────────────────
  it('T8: owner can SELECT their own application', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${USER_OWNER}","role":"authenticated"}';
      `);
      return tx<{ id: string; status: string }[]>`
        select id, status from public.saathi_applications where id = ${APP_ID}
      `;
    });
    expect(rows[0]?.status).toBe('submitted');
  });

  // ── T11 (run before T9 so 'submitted' is still the status) ───────────
  it('T11: owner CANNOT flip status to approved (admin-only path)', async () => {
    let code: string | undefined;
    let rowCount = 0;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${USER_OWNER}","role":"authenticated"}';
        `);
        const result = await tx<{ id: string }[]>`
          update public.saathi_applications
             set status = 'approved'
           where id = ${APP_ID}
           returning id
        `;
        rowCount = result.length;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    // RLS WITH CHECK rejects the post-update row (status=approved is not in
    // the allowed transition for the applicant policy). Either an error code
    // or 0 rows back is acceptable.
    if (code) {
      expect(code).toBe(INSUFFICIENT_PRIVILEGE);
    } else {
      expect(rowCount).toBe(0);
    }
  });

  // ── T12 ───────────────────────────────────────────────────────────────
  it('T12: immutability trigger blocks edits to legal_full_name', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${USER_OWNER}","role":"authenticated"}';
        `);
        await tx`
          update public.saathi_applications
             set legal_full_name = 'Tampered Name'
           where id = ${APP_ID}
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(RAISE_EXCEPTION);
  });

  // ── T10 ───────────────────────────────────────────────────────────────
  it("T10: non-owner cannot flip status to 'withdrawn' on someone else's row", async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${USER_OTHER}","role":"authenticated"}';
      `);
      return tx<{ id: string }[]>`
        update public.saathi_applications
           set status = 'withdrawn'
         where id = ${APP_ID}
         returning id
      `;
    });
    expect(rows.length).toBe(0);
  });

  // ── T9 ────────────────────────────────────────────────────────────────
  it("T9: owner can flip status to 'withdrawn' on their own row", async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${USER_OWNER}","role":"authenticated"}';
      `);
      return tx<{ id: string; status: string }[]>`
        update public.saathi_applications
           set status = 'withdrawn'
         where id = ${APP_ID}
         returning id, status
      `;
    });
    expect(rows[0]?.status).toBe('withdrawn');
  });

  // ── T14 ───────────────────────────────────────────────────────────────
  it('T14: second active application by same user violates the partial unique index', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        // Direct SQL bypassing RLS — tests the index, not the policy
        await tx`
          insert into public.saathi_applications ${sql({
            ...baseInsert,
            id: APP_ID_2,
            applicant_user_id: USER_OWNER,
          })}
        `;
        // First user-owned row was just flipped to 'withdrawn' by T9, so this
        // submitted insert should succeed. Now try a SECOND submitted insert
        // — that should hit the unique partial index.
        await tx`
          insert into public.saathi_applications ${sql({
            ...baseInsert,
            id: 'a8000000-0000-0000-0000-000000000012',
            applicant_user_id: USER_OWNER,
          })}
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(UNIQUE_VIOLATION);
    // Cleanup the second row if it landed
    await sql`delete from public.saathi_applications where id = 'a8000000-0000-0000-0000-000000000012'`;
  });

  // ── T13 ───────────────────────────────────────────────────────────────
  it('T13: DELETE is blocked for owner (no DELETE policy)', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${USER_OWNER}","role":"authenticated"}';
      `);
      return tx<{ id: string }[]>`
        delete from public.saathi_applications where id = ${APP_ID}
        returning id
      `;
    });
    expect(rows.length).toBe(0);
  });

  // ── T15 ───────────────────────────────────────────────────────────────
  it('T15: CHECK rejects video_intro_url that is not on a known host', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx`
          insert into public.saathi_applications ${sql({
            ...baseInsert,
            id: 'a8000000-0000-0000-0000-000000000020',
            applicant_user_id: USER_OWNER,
            video_intro_url: 'https://example.com/random-host/video',
          })}
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(CHECK_VIOLATION);
  });

  // ── T16 ───────────────────────────────────────────────────────────────
  it('T16: CHECK rejects aadhaar_last4 that is not 4 digits', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx`
          insert into public.saathi_applications ${sql({
            ...baseInsert,
            id: 'a8000000-0000-0000-0000-000000000021',
            applicant_user_id: USER_OWNER,
            aadhaar_last4: 'ABCD',
          })}
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(CHECK_VIOLATION);
  });
});
