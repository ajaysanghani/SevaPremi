/**
 * RLS tests for blueprint_ngo_options (P3.12 Slice 4 / ADR 014).
 *
 * Requires DATABASE_URL pointing at the SevaPremi-Test Supabase instance.
 * Skipped automatically in CI (no DATABASE_URL); run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Coverage:
 *   N1  anon cannot INSERT into blueprint_ngo_options
 *   N2  non-author authenticated user cannot INSERT (even with a valid NGO)
 *   N3  author cannot INSERT a non-NGO / unverified stakeholder
 *   N4  author CAN INSERT a verified NGO stakeholder
 *   N5  anon CAN SELECT blueprint_ngo_options (picker is public)
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;
const INSUFFICIENT_PRIVILEGE = '42501';

// Stable UUIDs scoped to this test file (N-series) — distinct from C-series
// (entitlements test) and B-series (sections test) to avoid fixture conflicts.
const USER_N1 = '0ee10000-0000-0000-0000-000000000001'; // blueprint author
const USER_N2 = '0ee10000-0000-0000-0000-000000000002'; // unrelated member
const CONTENT_N = '0ee10000-0000-0000-0000-0000000000e1'; // USER_N1's blueprint
const NGO_VERIFIED = '0ee10000-0000-0000-0000-000000000f01'; // verified NGO stakeholder
const NGO_UNVERIFIED = '0ee10000-0000-0000-0000-000000000f02'; // unverified stakeholder
const ORG_CORPORATE = '0ee10000-0000-0000-0000-000000000f03'; // wrong kind (corporate)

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

async function ensureStakeholder(
  sql: postgres.Sql,
  id: string,
  slug: string,
  kind: string,
  verified: boolean,
) {
  await sql`
    insert into public.stakeholders (id, name, slug, kind, verified)
    values (${id}, ${slug}, ${slug}, ${kind}, ${verified})
    on conflict (id) do nothing
  `;
}

function asUser(tx: postgres.TransactionSql, userId: string) {
  return tx.unsafe(
    `set local role authenticated; set local "request.jwt.claims" = '{"sub":"${userId}","role":"authenticated"}';`,
  );
}

describe.skipIf(!DB)('RLS: blueprint_ngo_options', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);

    await ensureProfile(sql, USER_N1, 'p312-ngo-author-n1');
    await ensureProfile(sql, USER_N2, 'p312-ngo-member-n2');
    await ensureBlueprintShell(sql, CONTENT_N, USER_N1, 'p312-ngo-options-test-n');
    await ensureStakeholder(sql, NGO_VERIFIED, 'test-ngo-verified-p312', 'ngo', true);
    await ensureStakeholder(sql, NGO_UNVERIFIED, 'test-ngo-unverified-p312', 'ngo', false);
    await ensureStakeholder(sql, ORG_CORPORATE, 'test-org-corporate-p312', 'corporate', true);

    // Clean up from any prior run
    await sql`delete from public.blueprint_ngo_options where blueprint_content_id = ${CONTENT_N}`;
  });

  afterAll(async () => {
    await sql`delete from public.blueprint_ngo_options where blueprint_content_id = ${CONTENT_N}`;
    await sql`delete from public.content where id = ${CONTENT_N}`;
    await sql`delete from public.stakeholders where id in (${NGO_VERIFIED}, ${NGO_UNVERIFIED}, ${ORG_CORPORATE})`;
    await sql.end();
  });

  it('N1: anon cannot INSERT into blueprint_ngo_options', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.blueprint_ngo_options (blueprint_content_id, stakeholder_id, added_by)
          values (${CONTENT_N}, ${NGO_VERIFIED}, ${USER_N1})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('N2: non-author authenticated user cannot INSERT', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_N2);
        await tx`
          insert into public.blueprint_ngo_options (blueprint_content_id, stakeholder_id, added_by)
          values (${CONTENT_N}, ${NGO_VERIFIED}, ${USER_N2})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('N3: author cannot INSERT an unverified NGO stakeholder', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_N1);
        await tx`
          insert into public.blueprint_ngo_options (blueprint_content_id, stakeholder_id, added_by)
          values (${CONTENT_N}, ${NGO_UNVERIFIED}, ${USER_N1})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('N3b: author cannot INSERT a wrong-kind stakeholder (corporate, verified=true)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_N1);
        await tx`
          insert into public.blueprint_ngo_options (blueprint_content_id, stakeholder_id, added_by)
          values (${CONTENT_N}, ${ORG_CORPORATE}, ${USER_N1})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('N4: author CAN INSERT a verified NGO stakeholder', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, USER_N1);
      await tx`
        insert into public.blueprint_ngo_options (blueprint_content_id, stakeholder_id, added_by)
        values (${CONTENT_N}, ${NGO_VERIFIED}, ${USER_N1})
      `;
    });

    const rows = await sql<{ stakeholder_id: string }[]>`
      select stakeholder_id from public.blueprint_ngo_options
      where blueprint_content_id = ${CONTENT_N}
    `;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.stakeholder_id).toBe(NGO_VERIFIED);
  });

  it('N5: anon CAN SELECT blueprint_ngo_options', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      return tx<{ stakeholder_id: string }[]>`
        select stakeholder_id from public.blueprint_ngo_options
        where blueprint_content_id = ${CONTENT_N}
      `;
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.stakeholder_id).toBe(NGO_VERIFIED);
  });
});
