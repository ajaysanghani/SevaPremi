/**
 * service_role table-privilege tests (P4.10 follow-up / 20260716000002).
 *
 * The v2 clean-slate wiped service_role's table grants AND the schema's default
 * ACLs, so every true service-role request (Razorpay webhook, signed-out server
 * flows, direct service-key REST) failed 42501. These tests pin the restored
 * stock-Supabase posture. service_role has BYPASSRLS, so table privileges are
 * the only gate being tested here — RLS suites live in the rls-*.test.ts files.
 *
 * Requires DATABASE_URL pointing at the SevaPremi-Test Supabase instance.
 * Skipped automatically in CI (no DATABASE_URL); run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Coverage:
 *   S1  service_role can SELECT blueprint_sections (was 42501 pre-migration)
 *   S2  service_role can INSERT + DELETE blueprint_entitlements (the checkout
 *       webhook's grant path — apps/web/app/api/razorpay/webhook)
 *   S3  service_role can SELECT blueprint_card_view (security_invoker view +
 *       its underlying tables)
 *   S4  anon posture unchanged by the blanket grant: anon INSERT into
 *       blueprint_entitlements still fails 42501
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;
const INSUFFICIENT_PRIVILEGE = '42501';

// Stable UUIDs scoped to this file — distinct from the B/C/E-series fixtures.
const USER_F = '0cc40000-0000-0000-0000-000000000001'; // blueprint author
const USER_G = '0cc40000-0000-0000-0000-000000000002'; // entitlement buyer
const CONTENT_F = '0cc40000-0000-0000-0000-0000000000f1'; // USER_F's blueprint

// profiles.id FKs to auth.users(id) since v2 — create the auth user first.
async function ensureProfile(sql: postgres.Sql, id: string, username: string) {
  await sql`
    insert into auth.users (
      id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      ${id}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      ${`${username}@rls-test.sevapremi.in`},
      extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')),
      now(), ${sql.json({ username })}, now(), now(), '', '', '', ''
    )
    on conflict (id) do nothing
  `;
  await sql`
    insert into public.profiles (id, username)
    values (${id}, ${username})
    on conflict do nothing
  `;
}

describe.skipIf(!DB)('Grants: service_role table privileges (20260716000002)', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);
    await ensureProfile(sql, USER_F, 'p410-svc-author-f');
    await ensureProfile(sql, USER_G, 'p410-svc-buyer-g');
    await sql`
      insert into public.content (
        id, type, slug, author_id, source_lang, visibility, moderation_state, tags_cache
      )
      values (
        ${CONTENT_F}, 'solution_blueprint', 'p410-svc-grants-test-f', ${USER_F}, 'en',
        'public', 'visible', '{}'
      )
      on conflict (id) do nothing
    `;
    await sql`delete from public.blueprint_entitlements where blueprint_content_id = ${CONTENT_F}`;
    await sql`delete from public.blueprint_sections where blueprint_content_id = ${CONTENT_F}`;
    await sql`
      insert into public.blueprint_sections (blueprint_content_id, section_key, body_md, is_premium)
      values (${CONTENT_F}, 'problem-understanding', 'Free section for grant tests.', false)
    `;
  });

  afterAll(async () => {
    await sql`delete from public.blueprint_entitlements where blueprint_content_id = ${CONTENT_F}`;
    await sql`delete from public.blueprint_sections where blueprint_content_id = ${CONTENT_F}`;
    await sql`delete from public.content where id = ${CONTENT_F}`;
    await sql.end();
  });

  it('S1: service_role can SELECT blueprint_sections', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role service_role`);
      return tx<{ section_key: string }[]>`
        select section_key from public.blueprint_sections
        where blueprint_content_id = ${CONTENT_F}
      `;
    });
    expect(rows).toHaveLength(1);
  });

  it('S2: service_role can INSERT + DELETE blueprint_entitlements (webhook path)', async () => {
    const inserted = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role service_role`);
      await tx`
        insert into public.blueprint_entitlements (buyer_id, blueprint_content_id, source)
        values (${USER_G}, ${CONTENT_F}, 'purchase')
      `;
      const rows = await tx<{ id: string }[]>`
        select id from public.blueprint_entitlements
        where blueprint_content_id = ${CONTENT_F} and buyer_id = ${USER_G}
      `;
      await tx`
        delete from public.blueprint_entitlements
        where blueprint_content_id = ${CONTENT_F} and buyer_id = ${USER_G}
      `;
      return rows;
    });
    expect(inserted).toHaveLength(1);
  });

  it('S3: service_role can SELECT blueprint_card_view (security_invoker view)', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role service_role`);
      return tx<{ slug: string }[]>`
        select slug from public.blueprint_card_view where content_id = ${CONTENT_F}
      `;
    });
    // The fixture has no solution_blueprint_details row, so zero rows is fine —
    // the assertion is that the query executes without 42501.
    expect(Array.isArray(rows)).toBe(true);
  });

  it('S4: anon INSERT into blueprint_entitlements still fails 42501', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.blueprint_entitlements (buyer_id, blueprint_content_id, source)
          values (${USER_G}, ${CONTENT_F}, 'purchase')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });
});
