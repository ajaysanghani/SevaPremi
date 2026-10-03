/**
 * RLS tests for blueprint_innovators (P3.13 Slice 8 / ADR 015).
 *
 * Requires DATABASE_URL → SevaPremi-Test. Skipped automatically in CI; run with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Coverage:
 *   I1  anon cannot INSERT
 *   I2  non-author authenticated user cannot INSERT (even with a listed innovator)
 *   I3  author cannot INSERT a profile WITHOUT a listed innovator facet (draft)
 *   I4  author CAN INSERT a profile WITH a listed innovator facet
 *   I5  anon CAN SELECT (the "powered by" credit is public)
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;
const INSUFFICIENT_PRIVILEGE = '42501';

const USER_I1 = '0ff10000-0000-0000-0000-000000000001'; // blueprint author
const USER_I2 = '0ff10000-0000-0000-0000-000000000002'; // unrelated member
const INNOV_LISTED = '0ff10000-0000-0000-0000-0000000000a1'; // listed innovator facet
const INNOV_DRAFT = '0ff10000-0000-0000-0000-0000000000a2'; // draft innovator facet (ineligible)
const CONTENT_I = '0ff10000-0000-0000-0000-0000000000e1'; // USER_I1's blueprint

async function ensureProfile(sql: postgres.Sql, id: string, username: string) {
  await sql`insert into public.profiles (id, username) values (${id}, ${username}) on conflict do nothing`;
}

async function ensureBlueprintShell(sql: postgres.Sql, id: string, authorId: string, slug: string) {
  await sql`
    insert into public.content (
      id, type, slug, author_id, source_lang, visibility, moderation_state, tags_cache
    )
    values (${id}, 'solution_blueprint', ${slug}, ${authorId}, 'en', 'public', 'visible', '{}')
    on conflict (id) do nothing
  `;
}

async function ensureFacet(sql: postgres.Sql, profileId: string, status: string) {
  await sql`
    insert into public.profile_facets (profile_id, facet_kind, status, created_by)
    values (${profileId}, 'innovator', ${status}, ${profileId})
    on conflict (profile_id, facet_kind) do update set status = excluded.status
  `;
}

function asUser(tx: postgres.TransactionSql, userId: string) {
  return tx.unsafe(
    `set local role authenticated; set local "request.jwt.claims" = '{"sub":"${userId}","role":"authenticated"}';`,
  );
}

describe.skipIf(!DB)('RLS: blueprint_innovators', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);
    await ensureProfile(sql, USER_I1, 'p313-innov-author-i1');
    await ensureProfile(sql, USER_I2, 'p313-innov-member-i2');
    await ensureProfile(sql, INNOV_LISTED, 'p313-innov-listed-a1');
    await ensureProfile(sql, INNOV_DRAFT, 'p313-innov-draft-a2');
    await ensureBlueprintShell(sql, CONTENT_I, USER_I1, 'p313-innovators-test-i');
    await ensureFacet(sql, INNOV_LISTED, 'listed');
    await ensureFacet(sql, INNOV_DRAFT, 'draft');
    await sql`delete from public.blueprint_innovators where blueprint_content_id = ${CONTENT_I}`;
  });

  afterAll(async () => {
    await sql`delete from public.blueprint_innovators where blueprint_content_id = ${CONTENT_I}`;
    await sql`delete from public.content where id = ${CONTENT_I}`;
    await sql`delete from public.profile_facets where profile_id in (${INNOV_LISTED}, ${INNOV_DRAFT})`;
    await sql.end();
  });

  it('I1: anon cannot INSERT', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.blueprint_innovators (blueprint_content_id, innovator_profile_id, added_by)
          values (${CONTENT_I}, ${INNOV_LISTED}, ${USER_I1})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('I2: non-author authenticated user cannot INSERT', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_I2);
        await tx`
          insert into public.blueprint_innovators (blueprint_content_id, innovator_profile_id, added_by)
          values (${CONTENT_I}, ${INNOV_LISTED}, ${USER_I2})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('I3: author cannot INSERT a profile without a listed innovator facet', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_I1);
        await tx`
          insert into public.blueprint_innovators (blueprint_content_id, innovator_profile_id, added_by)
          values (${CONTENT_I}, ${INNOV_DRAFT}, ${USER_I1})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('I4: author CAN INSERT a listed innovator', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, USER_I1);
      await tx`
        insert into public.blueprint_innovators (blueprint_content_id, innovator_profile_id, added_by)
        values (${CONTENT_I}, ${INNOV_LISTED}, ${USER_I1})
      `;
    });
    const rows = await sql<{ innovator_profile_id: string }[]>`
      select innovator_profile_id from public.blueprint_innovators
      where blueprint_content_id = ${CONTENT_I}
    `;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.innovator_profile_id).toBe(INNOV_LISTED);
  });

  it('I5: anon CAN SELECT', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      return tx<{ innovator_profile_id: string }[]>`
        select innovator_profile_id from public.blueprint_innovators
        where blueprint_content_id = ${CONTENT_I}
      `;
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.innovator_profile_id).toBe(INNOV_LISTED);
  });
});
