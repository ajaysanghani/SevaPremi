/**
 * RLS tests for blueprint_listings + blueprint_entitlements (P3.12 Slice 3 / ADR 014).
 *
 * Requires DATABASE_URL pointing at the SevaPremi-Test Supabase instance.
 * Skipped automatically in CI (no DATABASE_URL); run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Coverage:
 *   E1  anon cannot INSERT into blueprint_entitlements (no client write path)
 *   E2  non-entitled member cannot SELECT a premium section when listing is fixed
 *   E3  buyer WITH a service-role-seeded entitlement CAN SELECT a premium section
 *   E4  anon CAN SELECT a premium section when the listing is free (pricing_mode='free')
 *   E5  non-author cannot INSERT a blueprint_listings row for someone else's blueprint
 *   E6  anon can evaluate the sections policy (free-section SELECT succeeds) but
 *       reads ZERO entitlement rows — guards the P4.10 anon grant (20260716000001):
 *       without it every anon blueprint_sections SELECT fails 42501; with it the
 *       buyer-only RLS must still hide all rows from anon.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;
const INSUFFICIENT_PRIVILEGE = '42501';

// Stable UUIDs scoped to this test file — distinct from the B-series in
// rls-blueprint-sections-v2.test.ts to avoid fixture conflicts.
const USER_C = '0cc30000-0000-0000-0000-000000000001'; // blueprint author
const USER_D = '0cc30000-0000-0000-0000-000000000002'; // unrelated member (no entitlement)
const USER_E = '0cc30000-0000-0000-0000-000000000003'; // buyer (service-role entitlement seeded)
const CONTENT_C = '0cc30000-0000-0000-0000-0000000000c1'; // USER_C's blueprint

// profiles.id FKs to auth.users(id) since v2 — create the auth user first
// (mirrors packages/db/src/seed/marketplace-demo.ts ensureProfile).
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

async function ensureBlueprintShell(sql: postgres.Sql, id: string, authorId: string, slug: string) {
  await sql`
    insert into public.content (
      id, type, slug, author_id, source_lang, visibility, moderation_state, tags_cache
    )
    values (
      ${id}, 'solution_blueprint', ${slug}, ${authorId}, 'en', 'public', 'visible', '{}'
    )
    on conflict (id) do nothing
  `;
}

function asUser(tx: postgres.TransactionSql, userId: string) {
  return tx.unsafe(
    `set local role authenticated; set local "request.jwt.claims" = '{"sub":"${userId}","role":"authenticated"}';`,
  );
}

describe.skipIf(!DB)('RLS: blueprint_listings + blueprint_entitlements', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);
    await ensureProfile(sql, USER_C, 'p312-ent-author-c');
    await ensureProfile(sql, USER_D, 'p312-ent-member-d');
    await ensureProfile(sql, USER_E, 'p312-ent-buyer-e');
    await ensureBlueprintShell(sql, CONTENT_C, USER_C, 'p312-entitlement-test-c');

    // Clean up from any prior run
    await sql`delete from public.blueprint_entitlements where blueprint_content_id = ${CONTENT_C}`;
    await sql`delete from public.blueprint_listings where blueprint_content_id = ${CONTENT_C}`;
    await sql`delete from public.blueprint_sections where blueprint_content_id = ${CONTENT_C}`;

    // Seed one premium section via service role
    await sql`
      insert into public.blueprint_sections (blueprint_content_id, section_key, body_md, is_premium)
      values (${CONTENT_C}, 'playbooks', 'Premium: implementation playbook.', true)
    `;
  });

  afterAll(async () => {
    await sql`delete from public.blueprint_entitlements where blueprint_content_id = ${CONTENT_C}`;
    await sql`delete from public.blueprint_listings where blueprint_content_id = ${CONTENT_C}`;
    await sql`delete from public.blueprint_sections where blueprint_content_id = ${CONTENT_C}`;
    await sql`delete from public.content where id = ${CONTENT_C}`;
    await sql.end();
  });

  it('E1: anon cannot INSERT into blueprint_entitlements', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.blueprint_entitlements (buyer_id, blueprint_content_id, source)
          values (${USER_D}, ${CONTENT_C}, 'purchase')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('E2: non-entitled member cannot SELECT premium section (no listing)', async () => {
    // No listing exists → premium gate is closed for non-authors
    const rows = await sql.begin(async (tx) => {
      await asUser(tx, USER_D);
      return tx<{ section_key: string }[]>`
        select section_key from public.blueprint_sections
        where blueprint_content_id = ${CONTENT_C} and section_key = 'playbooks'
      `;
    });
    expect(rows).toHaveLength(0);
  });

  it('E3: buyer WITH a service-role-seeded entitlement CAN SELECT premium section', async () => {
    // Seed the entitlement as service role (bypasses RLS — mirrors how checkout grants it)
    await sql`
      insert into public.blueprint_entitlements (buyer_id, blueprint_content_id, source)
      values (${USER_E}, ${CONTENT_C}, 'admin_grant')
      on conflict do nothing
    `;

    const rows = await sql.begin(async (tx) => {
      await asUser(tx, USER_E);
      return tx<{ section_key: string }[]>`
        select section_key from public.blueprint_sections
        where blueprint_content_id = ${CONTENT_C} and section_key = 'playbooks'
      `;
    });
    expect(rows).toHaveLength(1);
  });

  it('E4: anon CAN SELECT premium section when listing is free (pricing_mode=free)', async () => {
    // Create an active free listing via service role
    await sql`
      insert into public.blueprint_listings (
        blueprint_content_id, pricing_mode, ngo_pct, platform_pct, designer_pct, status
      )
      values (${CONTENT_C}, 'free', 10, 30, 60, 'active')
      on conflict (blueprint_content_id) do update set pricing_mode = 'free', status = 'active'
    `;

    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      return tx<{ section_key: string }[]>`
        select section_key from public.blueprint_sections
        where blueprint_content_id = ${CONTENT_C} and section_key = 'playbooks'
      `;
    });
    expect(rows).toHaveLength(1);
  });

  it('E6: anon free-section SELECT succeeds AND anon reads zero entitlement rows', async () => {
    // A free (non-premium) section must be readable by anon — this query used to
    // fail 42501 because the policy's entitlements branch referenced a table anon
    // had no grant on (fixed by 20260716000001).
    await sql`
      insert into public.blueprint_sections (blueprint_content_id, section_key, body_md, is_premium)
      values (${CONTENT_C}, 'problem-understanding', 'Free: the problem dossier.', false)
      on conflict (blueprint_content_id, section_key) do update set is_premium = false
    `;
    // Precondition: the E3 entitlement must exist (service-role view), so the
    // anon zero-rows assertion below can't pass vacuously on an empty table.
    const countRows = await sql<{ n: number }[]>`
      select count(*)::int as n from public.blueprint_entitlements
      where blueprint_content_id = ${CONTENT_C}
    `;
    expect(countRows[0]?.n ?? 0).toBeGreaterThan(0);

    const { freeSections, entitlements } = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      const freeSections = await tx<{ section_key: string }[]>`
        select section_key from public.blueprint_sections
        where blueprint_content_id = ${CONTENT_C} and section_key = 'problem-understanding'
      `;
      const entitlements = await tx<{ id: string }[]>`
        select id from public.blueprint_entitlements
        where blueprint_content_id = ${CONTENT_C}
      `;
      return { freeSections, entitlements };
    });
    expect(freeSections).toHaveLength(1);
    expect(entitlements).toHaveLength(0);
  });

  it('E5: non-author cannot INSERT a blueprint_listings row for another author', async () => {
    // Remove the existing listing first so we can test INSERT (not UPDATE)
    await sql`delete from public.blueprint_listings where blueprint_content_id = ${CONTENT_C}`;

    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_D); // USER_D is not the author of CONTENT_C
        await tx`
          insert into public.blueprint_listings (
            blueprint_content_id, pricing_mode, ngo_pct, platform_pct, designer_pct, status
          )
          values (${CONTENT_C}, 'free', 10, 30, 60, 'active')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });
});
