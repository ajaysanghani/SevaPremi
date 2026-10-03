/**
 * RLS tests for problem_solution_blueprints (P3.13 Slice 5 / ADR 015).
 *
 * Requires DATABASE_URL → SevaPremi-Test. Skipped in CI; run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Coverage:
 *   P1  blueprint author CAN link a problem (added_by self + owns the blueprint)
 *   P2  a stranger (authors neither end) CANNOT insert a link (negative)
 *   P3  anon CANNOT insert a link (negative)
 *   P4  a problem author CANNOT link — curation is blueprint-side only (negative)
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;
const INSUFFICIENT_PRIVILEGE = '42501';

const USER_A = '0bb20000-0000-0000-0000-000000000071'; // blueprint author
const USER_B = '0bb20000-0000-0000-0000-000000000072'; // problem author
const USER_C = '0bb20000-0000-0000-0000-000000000073'; // stranger (authors neither)
const BLUEPRINT = '0bb20000-0000-0000-0000-0000000000e1';
const PROBLEM = '0bb20000-0000-0000-0000-0000000000e2'; // authored by B
const PROBLEM2 = '0bb20000-0000-0000-0000-0000000000e3'; // authored by B (for the negative + P4)

function asUser(tx: postgres.TransactionSql, userId: string) {
  return tx.unsafe(
    `set local role authenticated; set local "request.jwt.claims" = '{"sub":"${userId}","role":"authenticated"}';`,
  );
}

async function ensureContent(
  sql: postgres.Sql,
  id: string,
  type: string,
  author: string,
  slug: string,
) {
  await sql`
    insert into public.content (id, type, slug, author_id, source_lang, visibility, moderation_state, tags_cache)
    values (${id}, ${type}, ${slug}, ${author}, 'en', 'public', 'visible', '{}')
    on conflict (id) do nothing
  `;
}

describe.skipIf(!DB)('RLS: problem_solution_blueprints', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);
    for (const [id, username] of [
      [USER_A, 'p313-psb-bp-author'],
      [USER_B, 'p313-psb-problem-author'],
      [USER_C, 'p313-psb-stranger'],
    ] as const) {
      await sql`insert into public.profiles (id, username) values (${id}, ${username}) on conflict do nothing`;
    }
    await ensureContent(sql, BLUEPRINT, 'solution_blueprint', USER_A, 'p313-psb-blueprint');
    await sql`insert into public.solution_blueprint_details (content_id, workflow_state) values (${BLUEPRINT}, 'active') on conflict do nothing`;
    await ensureContent(sql, PROBLEM, 'problem', USER_B, 'p313-psb-problem-1');
    await ensureContent(sql, PROBLEM2, 'problem', USER_B, 'p313-psb-problem-2');
    await sql`delete from public.problem_solution_blueprints where blueprint_content_id = ${BLUEPRINT}`;
  });

  afterAll(async () => {
    await sql`delete from public.problem_solution_blueprints where blueprint_content_id = ${BLUEPRINT}`;
    await sql`delete from public.solution_blueprint_details where content_id = ${BLUEPRINT}`;
    await sql`delete from public.content where id in (${BLUEPRINT}, ${PROBLEM}, ${PROBLEM2})`;
    await sql.end();
  });

  it('P1: blueprint author CAN link a problem', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, USER_A);
      await tx`
        insert into public.problem_solution_blueprints (problem_content_id, blueprint_content_id, added_by, role)
        values (${PROBLEM}, ${BLUEPRINT}, ${USER_A}, 'addresses')
      `;
    });
    const rows = await sql<{ role: string }[]>`
      select role from public.problem_solution_blueprints
      where problem_content_id = ${PROBLEM} and blueprint_content_id = ${BLUEPRINT}
    `;
    expect(rows).toHaveLength(1);
  });

  it('P2: a stranger (authors neither end) CANNOT insert a link', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_C);
        await tx`
          insert into public.problem_solution_blueprints (problem_content_id, blueprint_content_id, added_by, role)
          values (${PROBLEM2}, ${BLUEPRINT}, ${USER_C}, 'recommended')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('P3: anon CANNOT insert a link', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.problem_solution_blueprints (problem_content_id, blueprint_content_id, added_by, role)
          values (${PROBLEM2}, ${BLUEPRINT}, ${USER_C}, 'recommended')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('P4: a problem author CANNOT link (blueprint-side curation only)', async () => {
    // USER_B authored PROBLEM2 but NOT the blueprint, so the insert is denied — only
    // the blueprint author (or editorial) curates which problems a blueprint addresses.
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_B);
        await tx`
          insert into public.problem_solution_blueprints (problem_content_id, blueprint_content_id, added_by, role)
          values (${PROBLEM2}, ${BLUEPRINT}, ${USER_B}, 'recommended')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });
});
