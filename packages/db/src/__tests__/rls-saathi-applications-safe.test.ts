/**
 * Redaction tests for saathi_applications_safe view (DB audit follow-up, 12 Jun 2026).
 *
 * Skipped automatically in CI without DATABASE_URL; run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Covers:
 *   T1  — anon SELECT is blocked (view inherits underlying table RLS)
 *   T2  — editorial user reads via view and sees redacted PII values;
 *          aadhaar_full_encrypted is absent from result
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

const INSUFFICIENT_PRIVILEGE = '42501';

describe.skipIf(!DB)('RLS/redaction: saathi_applications_safe', () => {
  let sql: postgres.Sql;

  // is_editorial() returns true for this fixed UUID (see 20260523000001_v2_c0_extensions.sql)
  const EDITORIAL_UID = 'e0000000-0000-0000-0000-000000000001';
  // Distinct UUIDs from rls-saathi-applications.test.ts to avoid conflicts
  const USER_APPLICANT = 'a9000000-0000-0000-0000-000000000001';
  const APP_ID = 'a9000000-0000-0000-0000-000000000010';

  const KNOWN_PHONE = '+910000000099';
  const KNOWN_EMAIL = 'safe-view-test@test.local';
  const KNOWN_DOB = '1990-06-15';
  const KNOWN_AADHAAR = '9876';

  beforeAll(async () => {
    sql = postgres(DB!);
    // Create applicant auth.users row; profile is created automatically by the trigger
    await sql`
      insert into auth.users (id, email, raw_user_meta_data) values (
        ${USER_APPLICANT},
        'rls-saathi-safe-applicant@test.local',
        '{"username":"sa_safe_owner"}'::jsonb
      )
      on conflict (id) do nothing
    `;
    // Clean any prior test row
    await sql`delete from public.saathi_applications where id = ${APP_ID}`;
    // Insert test application row as postgres (bypasses RLS; immutability trigger is UPDATE-only)
    await sql`
      insert into public.saathi_applications (
        id, applicant_user_id,
        legal_full_name, phone, email, date_of_birth,
        aadhaar_last4, aadhaar_card_image_path, photo_path, video_intro_url,
        proposed_duration_months, proposed_hours_per_week,
        key_skills, locality_text, why_text,
        charter_read_confirmed, no_political_role_confirmed, age_18_plus_confirmed
      ) values (
        ${APP_ID}, ${USER_APPLICANT},
        'Safe View Test User',
        ${KNOWN_PHONE},
        ${KNOWN_EMAIL},
        ${KNOWN_DOB}::date,
        ${KNOWN_AADHAAR},
        ${'saathi/' + USER_APPLICANT + '/0/aadhaar.pdf'},
        ${'saathi/' + USER_APPLICANT + '/0/photo.jpg'},
        'https://drive.google.com/file/d/safe-test/view',
        3, 20,
        '{testing}',
        'Test Locality',
        'I want to apply because we have plenty of work to do in our locality and this fellowship gives me a structured way to do it.',
        true, true, true
      )
    `;
  });

  afterAll(async () => {
    await sql`delete from public.saathi_applications where id = ${APP_ID}`;
    await sql.end();
  });

  // ── T1 ────────────────────────────────────────────────────────────────
  it('T1: anon cannot SELECT from saathi_applications_safe', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`select * from public.saathi_applications_safe limit 1`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // ── T2 ────────────────────────────────────────────────────────────────
  it('T2: editorial user sees redacted PII and no aadhaar_full_encrypted column', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`
        set local role authenticated;
        set local "request.jwt.claims" = '{"sub":"${EDITORIAL_UID}","role":"authenticated"}';
      `);
      return tx<Record<string, unknown>[]>`
        select * from public.saathi_applications_safe
        where id = ${APP_ID}
      `;
    });

    expect(rows).toHaveLength(1);
    const row = rows[0]!;

    // PII columns are present but redacted
    expect(row['phone']).not.toBe(KNOWN_PHONE);
    expect(row['email']).not.toBe(KNOWN_EMAIL);
    // redact_dob returns year-only text, not a full date string
    expect(row['date_of_birth']).toBe('1990');
    expect(row['aadhaar_last4']).toBe('XXXX');

    // aadhaar_full_encrypted must not appear in the view at all
    expect('aadhaar_full_encrypted' in row).toBe(false);

    // Non-PII columns survive unredacted
    expect(row['legal_full_name']).toBe('Safe View Test User');
    expect(row['status']).toBe('submitted');
  });
});
