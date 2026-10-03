/**
 * RLS tests for blueprint_sections (P3.12 Slice 2 / ADR 014).
 *
 * Requires DATABASE_URL pointing at the SevaPremi-Test Supabase instance.
 * Skipped automatically in CI (no DATABASE_URL); run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Coverage:
 *   B1  anon cannot INSERT a blueprint_sections row
 *   B2  non-author member cannot INSERT a section
 *   B3  parent-blueprint author CAN INSERT a section
 *   B4  anon CANNOT SELECT a premium section (gating; entitlements land Slice 3)
 *   B5  anon CAN SELECT a free section of a public blueprint
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;
const INSUFFICIENT_PRIVILEGE = '42501';

const USER_A = '0bb20000-0000-0000-0000-000000000001'; // author
const USER_B = '0bb20000-0000-0000-0000-000000000002'; // unrelated member
const CONTENT_A = '0bb20000-0000-0000-0000-0000000000a1'; // USER_A's blueprint shell

async function ensureProfile(sql: postgres.Sql, id: string, username: string) {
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

describe.skipIf(!DB)('RLS: blueprint_sections', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);
    await ensureProfile(sql, USER_A, 'p312-bp-author-a');
    await ensureProfile(sql, USER_B, 'p312-bp-member-b');
    await ensureBlueprintShell(sql, CONTENT_A, USER_A, 'p312-blueprint-sections-a');
    await sql`delete from public.blueprint_sections where blueprint_content_id = ${CONTENT_A}`;
    // Seed one free + one premium section via service role (bypasses RLS).
    await sql`
      insert into public.blueprint_sections (blueprint_content_id, section_key, body_md, is_premium)
      values
        (${CONTENT_A}, 'problem-understanding', 'Free: data, root causes, stakeholders.', false),
        (${CONTENT_A}, 'sops', 'Premium: detailed step-by-step instructions.', true)
    `;
  });

  afterAll(async () => {
    await sql`delete from public.blueprint_sections where blueprint_content_id = ${CONTENT_A}`;
    await sql`delete from public.content where id = ${CONTENT_A}`;
    await sql.end();
  });

  it('B1: anon cannot INSERT a blueprint_sections row', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.blueprint_sections (blueprint_content_id, section_key, body_md)
          values (${CONTENT_A}, 'roles-and-team', 'x')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('B2: non-author member cannot INSERT a section', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_B);
        await tx`
          insert into public.blueprint_sections (blueprint_content_id, section_key, body_md)
          values (${CONTENT_A}, 'roles-and-team', 'x')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('B3: parent-blueprint author CAN INSERT a section', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, USER_A);
      await tx`
        insert into public.blueprint_sections (blueprint_content_id, section_key, body_md, position)
        values (${CONTENT_A}, 'impact-metrics', 'Outcomes and KPIs.', 6)
      `;
    });
    const rows = await sql<{ section_key: string }[]>`
      select section_key from public.blueprint_sections
      where blueprint_content_id = ${CONTENT_A} and section_key = 'impact-metrics'
    `;
    expect(rows).toHaveLength(1);
  });

  it('B4: anon CANNOT SELECT a premium section', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      return tx<{ section_key: string }[]>`
        select section_key from public.blueprint_sections
        where blueprint_content_id = ${CONTENT_A} and section_key = 'sops'
      `;
    });
    expect(rows).toHaveLength(0);
  });

  it('B5: anon CAN SELECT a free section of a public blueprint', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      return tx<{ section_key: string }[]>`
        select section_key from public.blueprint_sections
        where blueprint_content_id = ${CONTENT_A} and section_key = 'problem-understanding'
      `;
    });
    expect(rows).toHaveLength(1);
  });
});
