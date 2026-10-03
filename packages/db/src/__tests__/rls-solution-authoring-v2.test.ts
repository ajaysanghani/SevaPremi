/**
 * Negative RLS tests for the v2 solution_blueprint_details INSERT policy after P3.10
 * Slice 3 (open authoring). Confirms that widening the author audience to all
 * members stays safe: members may only create DRAFTS for their own content,
 * and cannot self-publish on insert.
 *
 * Requires DATABASE_URL pointing at the SevaPremi-Test Supabase instance.
 * Skipped automatically in CI (no DATABASE_URL); run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Coverage:
 *   A1  anon cannot INSERT a solution_blueprint_details row
 *   A2  member CAN INSERT a draft for their own solution_blueprint content
 *   A3  member CANNOT INSERT workflow_state='active' (self-publish blocked)
 *   A4  member CANNOT INSERT a draft for content they do not author
 *   A5  author CANNOT self-activate (in_review→active blocked; verifier-only)
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

const INSUFFICIENT_PRIVILEGE = '42501';
const RAISE_EXCEPTION = 'P0001'; // guard_solution_workflow_state raises plainly

const USER_A = '0aa10000-0000-0000-0000-000000000001'; // author
const USER_B = '0aa10000-0000-0000-0000-000000000002'; // unrelated member
const CONTENT_A = '0aa10000-0000-0000-0000-0000000000a1'; // USER_A's template shell

async function ensureProfile(sql: postgres.Sql, id: string, username: string) {
  await sql`
    insert into public.profiles (id, username)
    values (${id}, ${username})
    on conflict do nothing
  `;
}

async function ensureTemplateShell(sql: postgres.Sql, id: string, authorId: string, slug: string) {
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

describe.skipIf(!DB)('RLS: v2 solution_blueprint_details INSERT (open authoring)', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);
    await ensureProfile(sql, USER_A, 'p310-author-a');
    await ensureProfile(sql, USER_B, 'p310-member-b');
    await ensureTemplateShell(sql, CONTENT_A, USER_A, 'p310-open-authoring-a');
    // Start clean — no detail row yet (tests insert it).
    await sql`delete from public.solution_blueprint_details where content_id = ${CONTENT_A}`;
  });

  afterAll(async () => {
    await sql`delete from public.solution_blueprint_details where content_id = ${CONTENT_A}`;
    await sql`delete from public.content where id = ${CONTENT_A}`;
    await sql.end();
  });

  it('A1: anon cannot INSERT a solution_blueprint_details row', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.solution_blueprint_details (content_id, workflow_state)
          values (${CONTENT_A}, 'draft')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('A3: member CANNOT INSERT workflow_state=active (self-publish blocked)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_A);
        await tx`
          insert into public.solution_blueprint_details (content_id, workflow_state)
          values (${CONTENT_A}, 'active')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('A4: member CANNOT INSERT a draft for content they do not author', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_B);
        await tx`
          insert into public.solution_blueprint_details (content_id, workflow_state)
          values (${CONTENT_A}, 'draft')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('A2: member CAN INSERT a draft for their own content', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, USER_A);
      await tx`
        insert into public.solution_blueprint_details (content_id, methodology_md, workflow_state)
        values (${CONTENT_A}, 'A reusable approach with enough text to be meaningful.', 'draft')
      `;
    });
    const rows = await sql<{ content_id: string; workflow_state: string }[]>`
      select content_id, workflow_state from public.solution_blueprint_details where content_id = ${CONTENT_A}
    `;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.workflow_state).toBe('draft');
  });

  it('A5: author CANNOT self-activate (in_review→active is verifier-only)', async () => {
    // Ensure a row exists and is in_review (service-role bypasses RLS/guard).
    await sql`
      insert into public.solution_blueprint_details (content_id, workflow_state)
      values (${CONTENT_A}, 'in_review')
      on conflict (content_id) do update set workflow_state = 'in_review'
    `;

    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_A);
        await tx`
          update public.solution_blueprint_details set workflow_state = 'active' where content_id = ${CONTENT_A}
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(RAISE_EXCEPTION);

    const [row] = await sql<{ workflow_state: string }[]>`
      select workflow_state from public.solution_blueprint_details where content_id = ${CONTENT_A}
    `;
    expect(row?.workflow_state).toBe('in_review');
  });
});
