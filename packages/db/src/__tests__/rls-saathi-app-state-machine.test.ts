/**
 * State-machine tests for saathi_applications (P2.7.2 PR 2).
 *
 * Skipped automatically without DATABASE_URL; run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Covers the SECURITY DEFINER transition functions:
 *   - saathi_app_start_review(p_app_id)
 *   - saathi_app_approve(p_app_id, p_approved_duration_months, p_approved_hours_per_week)
 *   - saathi_app_reject(p_app_id, p_reason)
 *
 * Test matrix:
 *   M1  — non-admin caller cannot call start_review
 *   M2  — admin caller flips submitted → under_review and writes audit_log row
 *   M3  — start_review on a non-submitted app raises P0001
 *   M4  — non-admin caller cannot call approve
 *   M5  — admin approve: under_review → approved, mentor=approver, audit logged
 *   M6  — approve with bad duration is rejected (CHECK)
 *   M7  — approve on a non-under_review app raises P0001
 *   M8  — admin reject: writes rejected_at, rejection_reason; status=rejected
 *   M9  — reject with reason < 10 chars is rejected (CHECK)
 *   M10 — DELETE on audit_log is blocked
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

const INSUFFICIENT_PRIVILEGE = '42501';
const CHECK_VIOLATION = '23514';
const RAISE_EXCEPTION = 'P0001';

describe.skipIf(!DB)('Saathi state machine: saathi_app_*', () => {
  let sql: postgres.Sql;

  // Deterministic test fixtures
  const APPLICANT = 'a8000000-0000-0000-0000-000000000101';
  const NON_ADMIN = 'a8000000-0000-0000-0000-000000000102';
  const ADMIN = 'a8000000-0000-0000-0000-000000000103';
  const SUPER_ADMIN_GRANTER = 'a8000000-0000-0000-0000-000000000104';

  const APP_ID = 'a8000000-0000-0000-0000-000000000201';

  const baseInsert = (id: string, applicant: string) => ({
    id,
    applicant_user_id: applicant,
    legal_full_name: 'State Machine Test',
    phone: '+910000000000',
    email: 'sm-test@test.local',
    aadhaar_last4: '1234',
    aadhaar_card_image_path: `saathi/${applicant}/0/aadhaar.pdf`,
    photo_path: `saathi/${applicant}/0/photo.jpg`,
    video_intro_url: 'https://drive.google.com/file/d/abc/view',
    proposed_duration_months: 3,
    proposed_hours_per_week: 20,
    key_skills: ['testing'],
    locality_text: 'Test Locality',
    why_text:
      'Long enough body to satisfy the 50-character minimum constraint imposed by the schema.',
    charter_read_confirmed: true,
    no_political_role_confirmed: true,
    age_18_plus_confirmed: true,
  });

  beforeAll(async () => {
    sql = postgres(DB!);

    // Seed users
    await sql`
      insert into auth.users (id, email, raw_user_meta_data) values
        (${APPLICANT},            'sm-applicant@test.local', '{"username":"sm_applicant"}'::jsonb),
        (${NON_ADMIN},            'sm-nonadmin@test.local',  '{"username":"sm_nonadmin"}'::jsonb),
        (${ADMIN},                'sm-admin@test.local',     '{"username":"sm_admin"}'::jsonb),
        (${SUPER_ADMIN_GRANTER},  'sm-granter@test.local',   '{"username":"sm_granter"}'::jsonb)
      on conflict (id) do nothing
    `;

    // Grant saathi_admin to ADMIN. The granter must reference a profile id.
    // We grant super_admin to SUPER_ADMIN_GRANTER first (self-granted for test isolation),
    // then ADMIN gets saathi_admin granted_by=SUPER_ADMIN_GRANTER.
    await sql`
      insert into public.moderator_roles (user_id, role, granted_by)
      values (${SUPER_ADMIN_GRANTER}, 'super_admin', ${SUPER_ADMIN_GRANTER})
      on conflict do nothing
    `;
    await sql`
      insert into public.moderator_roles (user_id, role, granted_by)
      values (${ADMIN}, 'saathi_admin', ${SUPER_ADMIN_GRANTER})
      on conflict do nothing
    `;

    // Clean prior runs
    await sql`delete from public.saathi_applications where id = ${APP_ID}`;
    await sql`delete from public.audit_log where entity_id = ${APP_ID}`;

    // Seed application in 'submitted' state
    await sql`insert into public.saathi_applications ${sql(baseInsert(APP_ID, APPLICANT))}`;
  });

  afterAll(async () => {
    await sql`delete from public.saathi_applications where id = ${APP_ID}`;
    await sql`delete from public.audit_log where entity_id = ${APP_ID}`;
    await sql`delete from public.moderator_roles where user_id in (${ADMIN}, ${SUPER_ADMIN_GRANTER})`;
    await sql.end();
  });

  // ── M1 ────────────────────────────────────────────────────────────────
  it('M1: non-admin caller cannot call saathi_app_start_review', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${NON_ADMIN}","role":"authenticated"}';
        `);
        await tx`select public.saathi_app_start_review(${APP_ID}::uuid)`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // ── M2 ────────────────────────────────────────────────────────────────
  it('M2: admin caller flips submitted → under_review and writes audit_log', async () => {
    await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${ADMIN}","role":"authenticated"}';
      `);
      await tx`select public.saathi_app_start_review(${APP_ID}::uuid)`;
    });

    const rows = await sql<{ status: string }[]>`
      select status from public.saathi_applications where id = ${APP_ID}
    `;
    expect(rows[0]?.status).toBe('under_review');

    const audit = await sql<{ event: string; actor_id: string }[]>`
      select event, actor_id from public.audit_log
       where entity_id = ${APP_ID}
       order by created_at asc
    `;
    expect(audit.some((r) => r.event === 'saathi_app_review_started')).toBe(true);
  });

  // ── M3 ────────────────────────────────────────────────────────────────
  it('M3: start_review on a non-submitted app raises P0001', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${ADMIN}","role":"authenticated"}';
        `);
        // App is currently 'under_review' — cannot start_review again
        await tx`select public.saathi_app_start_review(${APP_ID}::uuid)`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(RAISE_EXCEPTION);
  });

  // ── M4 ────────────────────────────────────────────────────────────────
  it('M4: non-admin caller cannot call saathi_app_approve', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${NON_ADMIN}","role":"authenticated"}';
        `);
        await tx`select public.saathi_app_approve(${APP_ID}::uuid, 6, 20)`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // ── M6 ────────────────────────────────────────────────────────────────
  it('M6: approve with bad duration is rejected (CHECK)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${ADMIN}","role":"authenticated"}';
        `);
        await tx`select public.saathi_app_approve(${APP_ID}::uuid, 24, 20)`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(CHECK_VIOLATION);
  });

  // ── M5 ────────────────────────────────────────────────────────────────
  it('M5: admin approve writes mentor=approver and approved_at; audit logged', async () => {
    await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${ADMIN}","role":"authenticated"}';
      `);
      await tx`select public.saathi_app_approve(${APP_ID}::uuid, 6, 20)`;
    });

    const rows = await sql<
      {
        status: string;
        mentor_user_id: string;
        approved_by: string;
        approved_duration_months: number;
        approved_hours_per_week: number;
      }[]
    >`
      select status, mentor_user_id, approved_by, approved_duration_months, approved_hours_per_week
        from public.saathi_applications where id = ${APP_ID}
    `;
    expect(rows[0]?.status).toBe('approved');
    expect(rows[0]?.mentor_user_id).toBe(ADMIN);
    expect(rows[0]?.approved_by).toBe(ADMIN);
    expect(rows[0]?.approved_duration_months).toBe(6);
    expect(rows[0]?.approved_hours_per_week).toBe(20);

    const audit = await sql<{ event: string }[]>`
      select event from public.audit_log
       where entity_id = ${APP_ID} and event = 'saathi_app_approved'
    `;
    expect(audit.length).toBe(1);
  });

  // ── M7 ────────────────────────────────────────────────────────────────
  it('M7: approve on a non-under_review app (already approved) raises P0001', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${ADMIN}","role":"authenticated"}';
        `);
        await tx`select public.saathi_app_approve(${APP_ID}::uuid, 6, 20)`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(RAISE_EXCEPTION);
  });

  // ── M8 ────────────────────────────────────────────────────────────────
  it('M8: admin reject on a fresh submitted app sets rejected_at, rejection_reason', async () => {
    const APP_ID_2 = 'a8000000-0000-0000-0000-000000000202';
    await sql`delete from public.saathi_applications where id = ${APP_ID_2}`;
    await sql`insert into public.saathi_applications ${sql(baseInsert(APP_ID_2, NON_ADMIN))}`;

    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${ADMIN}","role":"authenticated"}';
        `);
        await tx`
          select public.saathi_app_reject(
            ${APP_ID_2}::uuid,
            'Not enough community-work evidence yet — please re-apply with two references and a stronger video.'
          )
        `;
      });

      const rows = await sql<{ status: string; rejection_reason: string }[]>`
        select status, rejection_reason from public.saathi_applications where id = ${APP_ID_2}
      `;
      expect(rows[0]?.status).toBe('rejected');
      expect(rows[0]?.rejection_reason).toContain('community-work evidence');
    } finally {
      await sql`delete from public.saathi_applications where id = ${APP_ID_2}`;
      await sql`delete from public.audit_log where entity_id = ${APP_ID_2}`;
    }
  });

  // ── M9 ────────────────────────────────────────────────────────────────
  it('M9: reject with reason < 10 chars is rejected (CHECK)', async () => {
    const APP_ID_3 = 'a8000000-0000-0000-0000-000000000203';
    await sql`delete from public.saathi_applications where id = ${APP_ID_3}`;
    await sql`insert into public.saathi_applications ${sql(baseInsert(APP_ID_3, NON_ADMIN))}`;

    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${ADMIN}","role":"authenticated"}';
        `);
        await tx`select public.saathi_app_reject(${APP_ID_3}::uuid, 'short')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(CHECK_VIOLATION);

    await sql`delete from public.saathi_applications where id = ${APP_ID_3}`;
  });

  // ── M10 ───────────────────────────────────────────────────────────────
  it('M10: DELETE on audit_log is blocked (no DELETE policy)', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${ADMIN}","role":"authenticated"}';
      `);
      return tx<{ id: string }[]>`
        delete from public.audit_log where entity_id = ${APP_ID}
        returning id
      `;
    });
    expect(rows.length).toBe(0);
  });

  // ── Completion lifecycle (PR 4) ───────────────────────────────────────
  // M5 left APP_ID in 'approved' state with mentor=ADMIN.

  // ── M11 ───────────────────────────────────────────────────────────────
  it('M11: applicant flips approved → completion_requested via request_completion', async () => {
    await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${APPLICANT}","role":"authenticated"}';
      `);
      await tx`select public.saathi_app_request_completion(${APP_ID}::uuid, 540)`;
    });

    const rows = await sql<{ status: string; hours_logged: number }[]>`
      select status, hours_logged from public.saathi_applications where id = ${APP_ID}
    `;
    expect(rows[0]?.status).toBe('completion_requested');
    expect(rows[0]?.hours_logged).toBe(540);
  });

  // ── M12 ───────────────────────────────────────────────────────────────
  it('M12: a non-mentor admin cannot approve completion', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        // SUPER_ADMIN_GRANTER is a super_admin but NOT the mentor
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${SUPER_ADMIN_GRANTER}","role":"authenticated"}';
        `);
        await tx`select public.saathi_app_approve_completion(${APP_ID}::uuid)`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(RAISE_EXCEPTION);
  });

  // ── M13 ───────────────────────────────────────────────────────────────
  it('M13: mentor flips completion_requested → completed and gets a certificate id', async () => {
    await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${ADMIN}","role":"authenticated"}';
      `);
      await tx`select public.saathi_app_approve_completion(${APP_ID}::uuid)`;
    });

    const rows = await sql<{ status: string; completion_certificate_id: string | null }[]>`
      select status, completion_certificate_id
        from public.saathi_applications where id = ${APP_ID}
    `;
    expect(rows[0]?.status).toBe('completed');
    expect(rows[0]?.completion_certificate_id).toMatch(/^SP-\d{4}-[A-F0-9]{6}$/);
  });

  // ── M14 ───────────────────────────────────────────────────────────────
  it('M14: saathi_certificate_view returns 1 row for the issued cert id', async () => {
    const rows = await sql<{ completion_certificate_id: string }[]>`
      select completion_certificate_id from public.saathi_applications where id = ${APP_ID}
    `;
    const certId = rows[0]?.completion_certificate_id;
    expect(certId).toBeTruthy();
    if (!certId) return;

    // Anonymous (no JWT) — RLS function is SECURITY DEFINER and grant'd to anon
    const result = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      return tx<{ legal_full_name: string }[]>`
        select * from public.saathi_certificate_view(${certId})
      `;
    });
    expect(result.length).toBe(1);
    expect(result[0]?.legal_full_name).toBe('State Machine Test');
  });

  // ── M15 ───────────────────────────────────────────────────────────────
  it('M15: saathi_certificate_view returns 0 rows for an unknown id', async () => {
    const result = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      return tx<{ legal_full_name: string }[]>`
        select * from public.saathi_certificate_view('SP-2026-DEADBE')
      `;
    });
    expect(result.length).toBe(0);
  });

  // ── M16 ───────────────────────────────────────────────────────────────
  it('M16: revert_completion is callable by the mentor and flips back to approved', async () => {
    // Open a fresh row for this test that makes it to completion_requested.
    const APP_ID_REV = 'a8000000-0000-0000-0000-000000000301';
    try {
      await sql`delete from public.saathi_applications where id = ${APP_ID_REV}`;
      await sql`insert into public.saathi_applications ${sql({
        ...{
          id: APP_ID_REV,
          applicant_user_id: NON_ADMIN,
          legal_full_name: 'Revert Test',
          phone: '+910000000000',
          email: 'revert-test@test.local',
          aadhaar_last4: '1234',
          aadhaar_card_image_path: `saathi/${NON_ADMIN}/0/aadhaar.pdf`,
          photo_path: `saathi/${NON_ADMIN}/0/photo.jpg`,
          video_intro_url: 'https://drive.google.com/file/d/abc/view',
          proposed_duration_months: 3,
          proposed_hours_per_week: 20,
          key_skills: ['testing'],
          locality_text: 'Test Locality',
          why_text:
            'Long enough body to satisfy the 50-character minimum constraint imposed by the schema.',
          charter_read_confirmed: true,
          no_political_role_confirmed: true,
          age_18_plus_confirmed: true,
          status: 'completion_requested',
          mentor_user_id: ADMIN,
          approved_at: new Date().toISOString(),
          approved_by: ADMIN,
          approved_duration_months: 6,
          approved_hours_per_week: 20,
          completion_requested_at: new Date().toISOString(),
          hours_logged: 100,
        },
      })}`;

      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${ADMIN}","role":"authenticated"}';
        `);
        await tx`select public.saathi_app_revert_completion(${APP_ID_REV}::uuid)`;
      });

      const rows = await sql<{ status: string }[]>`
        select status from public.saathi_applications where id = ${APP_ID_REV}
      `;
      expect(rows[0]?.status).toBe('approved');
    } finally {
      await sql`delete from public.saathi_applications where id = ${APP_ID_REV}`;
      await sql`delete from public.audit_log where entity_id = ${APP_ID_REV}`;
    }
  });

  // ── M17 — mentor reassignment (super_admin override) ─────────────────
  it('M17: non-super_admin (saathi_admin only) cannot call reassign_mentor', async () => {
    const APP_ID_RA = 'a8000000-0000-0000-0000-000000000401';
    try {
      await sql`delete from public.saathi_applications where id = ${APP_ID_RA}`;
      await sql`insert into public.saathi_applications ${sql({
        id: APP_ID_RA,
        applicant_user_id: NON_ADMIN,
        legal_full_name: 'Reassign Test',
        phone: '+910000000000',
        email: 'reassign-test@test.local',
        aadhaar_last4: '1234',
        aadhaar_card_image_path: `saathi/${NON_ADMIN}/0/aadhaar.pdf`,
        photo_path: `saathi/${NON_ADMIN}/0/photo.jpg`,
        video_intro_url: 'https://drive.google.com/file/d/abc/view',
        proposed_duration_months: 3,
        proposed_hours_per_week: 20,
        key_skills: ['testing'],
        locality_text: 'Test Locality',
        why_text:
          'Long enough body to satisfy the 50-character minimum constraint imposed by the schema.',
        charter_read_confirmed: true,
        no_political_role_confirmed: true,
        age_18_plus_confirmed: true,
        status: 'approved',
        mentor_user_id: ADMIN,
        approved_at: new Date().toISOString(),
        approved_by: ADMIN,
        approved_duration_months: 6,
        approved_hours_per_week: 20,
      })}`;

      let code: string | undefined;
      try {
        await sql.begin(async (tx) => {
          // ADMIN is saathi_admin only, NOT super_admin.
          await tx.unsafe(`
            set local role authenticated;
            set local "request.jwt.claims" = '{"sub":"${ADMIN}","role":"authenticated"}';
          `);
          await tx`
            select public.saathi_app_reassign_mentor(${APP_ID_RA}::uuid, ${SUPER_ADMIN_GRANTER}::uuid)
          `;
        });
      } catch (err: unknown) {
        code = (err as { code?: string }).code;
      }
      expect(code).toBe(INSUFFICIENT_PRIVILEGE);
    } finally {
      await sql`delete from public.saathi_applications where id = ${APP_ID_RA}`;
      await sql`delete from public.audit_log where entity_id = ${APP_ID_RA}`;
    }
  });

  // ── M18 ───────────────────────────────────────────────────────────────
  it('M18: super_admin can reassign mentor; mentor_user_id flips + audit logged', async () => {
    const APP_ID_RA2 = 'a8000000-0000-0000-0000-000000000402';
    try {
      await sql`delete from public.saathi_applications where id = ${APP_ID_RA2}`;
      await sql`insert into public.saathi_applications ${sql({
        id: APP_ID_RA2,
        applicant_user_id: NON_ADMIN,
        legal_full_name: 'Reassign Happy Path',
        phone: '+910000000000',
        email: 'reassign-happy@test.local',
        aadhaar_last4: '1234',
        aadhaar_card_image_path: `saathi/${NON_ADMIN}/0/aadhaar.pdf`,
        photo_path: `saathi/${NON_ADMIN}/0/photo.jpg`,
        video_intro_url: 'https://drive.google.com/file/d/abc/view',
        proposed_duration_months: 3,
        proposed_hours_per_week: 20,
        key_skills: ['testing'],
        locality_text: 'Test Locality',
        why_text:
          'Long enough body to satisfy the 50-character minimum constraint imposed by the schema.',
        charter_read_confirmed: true,
        no_political_role_confirmed: true,
        age_18_plus_confirmed: true,
        status: 'approved',
        mentor_user_id: ADMIN,
        approved_at: new Date().toISOString(),
        approved_by: ADMIN,
        approved_duration_months: 6,
        approved_hours_per_week: 20,
      })}`;

      // SUPER_ADMIN_GRANTER is super_admin (set up in beforeAll). It reassigns
      // away from ADMIN (saathi_admin) to itself (super_admin counts as eligible).
      await sql.begin(async (tx) => {
        await tx.unsafe(`
          set local role authenticated;
          set local "request.jwt.claims" = '{"sub":"${SUPER_ADMIN_GRANTER}","role":"authenticated"}';
        `);
        await tx`
          select public.saathi_app_reassign_mentor(${APP_ID_RA2}::uuid, ${SUPER_ADMIN_GRANTER}::uuid)
        `;
      });

      const rows = await sql<{ mentor_user_id: string }[]>`
        select mentor_user_id from public.saathi_applications where id = ${APP_ID_RA2}
      `;
      expect(rows[0]?.mentor_user_id).toBe(SUPER_ADMIN_GRANTER);

      const audit = await sql<
        { event: string; payload_jsonb: { old_mentor_id: string; new_mentor_id: string } }[]
      >`
        select event, payload_jsonb from public.audit_log
         where entity_id = ${APP_ID_RA2} and event = 'saathi_app_mentor_reassigned'
      `;
      expect(audit.length).toBe(1);
      expect(audit[0]?.payload_jsonb.old_mentor_id).toBe(ADMIN);
      expect(audit[0]?.payload_jsonb.new_mentor_id).toBe(SUPER_ADMIN_GRANTER);
    } finally {
      await sql`delete from public.saathi_applications where id = ${APP_ID_RA2}`;
      await sql`delete from public.audit_log where entity_id = ${APP_ID_RA2}`;
    }
  });

  // ── M19 ───────────────────────────────────────────────────────────────
  it('M19: reassign_mentor on a completed row raises P0001 (terminal state)', async () => {
    const APP_ID_RA3 = 'a8000000-0000-0000-0000-000000000403';
    try {
      await sql`delete from public.saathi_applications where id = ${APP_ID_RA3}`;
      await sql`insert into public.saathi_applications ${sql({
        id: APP_ID_RA3,
        applicant_user_id: NON_ADMIN,
        legal_full_name: 'Reassign Terminal',
        phone: '+910000000000',
        email: 'reassign-term@test.local',
        aadhaar_last4: '1234',
        aadhaar_card_image_path: `saathi/${NON_ADMIN}/0/aadhaar.pdf`,
        photo_path: `saathi/${NON_ADMIN}/0/photo.jpg`,
        video_intro_url: 'https://drive.google.com/file/d/abc/view',
        proposed_duration_months: 3,
        proposed_hours_per_week: 20,
        key_skills: ['testing'],
        locality_text: 'Test Locality',
        why_text:
          'Long enough body to satisfy the 50-character minimum constraint imposed by the schema.',
        charter_read_confirmed: true,
        no_political_role_confirmed: true,
        age_18_plus_confirmed: true,
        status: 'completed',
        mentor_user_id: ADMIN,
        approved_at: new Date().toISOString(),
        approved_by: ADMIN,
        approved_duration_months: 6,
        approved_hours_per_week: 20,
        completion_approved_at: new Date().toISOString(),
        completion_certificate_id: 'SP-2026-FFFFFF',
        completion_certificate_path: `saathi/${APP_ID_RA3}/certificate.pdf`,
        completion_certificate_sha256:
          'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        hours_logged: 100,
      })}`;

      let code: string | undefined;
      try {
        await sql.begin(async (tx) => {
          await tx.unsafe(`
            set local role authenticated;
            set local "request.jwt.claims" = '{"sub":"${SUPER_ADMIN_GRANTER}","role":"authenticated"}';
          `);
          await tx`
            select public.saathi_app_reassign_mentor(${APP_ID_RA3}::uuid, ${SUPER_ADMIN_GRANTER}::uuid)
          `;
        });
      } catch (err: unknown) {
        code = (err as { code?: string }).code;
      }
      expect(code).toBe(RAISE_EXCEPTION);
    } finally {
      await sql`delete from public.saathi_applications where id = ${APP_ID_RA3}`;
      await sql`delete from public.audit_log where entity_id = ${APP_ID_RA3}`;
    }
  });
});
