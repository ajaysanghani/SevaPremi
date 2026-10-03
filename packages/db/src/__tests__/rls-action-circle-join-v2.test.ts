/**
 * P3.13 Slice 4 — Blueprint → Action Circle conversion loop.
 *
 * Covers the action_circle_count maintenance trigger (sync_blueprint_action_circle_count)
 * and the action_circle_members join RLS (the "Join" gate from a blueprint detail).
 *
 * Requires DATABASE_URL → SevaPremi-Test. Skipped in CI (no DATABASE_URL); run locally:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Coverage:
 *   T1  trigger: a circle anchored to a blueprint sets action_circle_count = 1
 *   J1  anon CANNOT INSERT an action_circle_members row (join gate)
 *   J2  a non-leader CANNOT add SOMEONE ELSE to a circle (only self / leader-invite)
 *   J3  a member CAN self-join (profile_id = auth.uid())
 *   T2  trigger: soft-deleting the circle drops action_circle_count back to 0
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;
const INSUFFICIENT_PRIVILEGE = '42501';

const USER_A = '0bb20000-0000-0000-0000-000000000061'; // blueprint author + circle creator/leader
const USER_B = '0bb20000-0000-0000-0000-000000000062'; // unrelated member
const USER_C = '0bb20000-0000-0000-0000-000000000063'; // a third, never-a-member stranger
const BLUEPRINT = '0bb20000-0000-0000-0000-0000000000d1';
const CIRCLE = '0bb20000-0000-0000-0000-0000000000d2';

function asUser(tx: postgres.TransactionSql, userId: string) {
  return tx.unsafe(
    `set local role authenticated; set local "request.jwt.claims" = '{"sub":"${userId}","role":"authenticated"}';`,
  );
}

async function countFor(sql: postgres.Sql, blueprintId: string): Promise<number> {
  const rows = await sql<{ action_circle_count: number }[]>`
    select action_circle_count from public.solution_blueprint_details where content_id = ${blueprintId}
  `;
  return rows[0]?.action_circle_count ?? -1;
}

describe.skipIf(!DB)('RLS + trigger: action circle join / count', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);
    for (const [id, username] of [
      [USER_A, 'p313-ac-author-a'],
      [USER_B, 'p313-ac-member-b'],
      [USER_C, 'p313-ac-stranger-c'],
    ] as const) {
      await sql`insert into public.profiles (id, username) values (${id}, ${username}) on conflict do nothing`;
    }
    // Clean any leftover (members → circle → details → content) so the trigger fires fresh.
    await sql`delete from public.action_circle_members where circle_id = ${CIRCLE}`;
    await sql`delete from public.action_circles where id = ${CIRCLE}`;
    await sql`delete from public.solution_blueprint_details where content_id = ${BLUEPRINT}`;
    await sql`delete from public.content where id = ${BLUEPRINT}`;

    await sql`
      insert into public.content (id, type, slug, author_id, source_lang, visibility, moderation_state, tags_cache)
      values (${BLUEPRINT}, 'solution_blueprint', 'p313-ac-blueprint', ${USER_A}, 'en', 'public', 'visible', '{}')
    `;
    await sql`
      insert into public.solution_blueprint_details (content_id, workflow_state)
      values (${BLUEPRINT}, 'active')
    `;
    // Inserting the anchored circle fires the trigger → count becomes 1.
    await sql`
      insert into public.action_circles (id, slug, name, anchor_solution_id, status, visibility, created_by)
      values (${CIRCLE}, 'p313-ac-circle', 'P3.13 anchor circle', ${BLUEPRINT}, 'recruiting', 'public', ${USER_A})
    `;
    await sql`
      insert into public.action_circle_members (circle_id, profile_id, role)
      values (${CIRCLE}, ${USER_A}, 'leader') on conflict do nothing
    `;
  });

  afterAll(async () => {
    await sql`delete from public.action_circle_members where circle_id = ${CIRCLE}`;
    await sql`delete from public.action_circles where id = ${CIRCLE}`;
    await sql`delete from public.solution_blueprint_details where content_id = ${BLUEPRINT}`;
    await sql`delete from public.content where id = ${BLUEPRINT}`;
    await sql.end();
  });

  it('T1: an anchored circle sets the blueprint action_circle_count to 1', async () => {
    expect(await countFor(sql, BLUEPRINT)).toBe(1);
  });

  it('J1: anon CANNOT INSERT an action_circle_members row', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.action_circle_members (circle_id, profile_id, role)
          values (${CIRCLE}, ${USER_B}, 'contributor')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('J2: a non-leader CANNOT add another member to the circle', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_B);
        // Target a never-a-member stranger so this is unambiguously an RLS denial,
        // not a primary-key collision with an existing membership row.
        await tx`
          insert into public.action_circle_members (circle_id, profile_id, role)
          values (${CIRCLE}, ${USER_C}, 'contributor')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('J3: a member CAN self-join (profile_id = auth.uid())', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, USER_B);
      await tx`
        insert into public.action_circle_members (circle_id, profile_id, role)
        values (${CIRCLE}, ${USER_B}, 'contributor')
      `;
    });
    const rows = await sql<{ profile_id: string }[]>`
      select profile_id from public.action_circle_members
      where circle_id = ${CIRCLE} and profile_id = ${USER_B}
    `;
    expect(rows).toHaveLength(1);
  });

  it('T2: soft-deleting the circle drops action_circle_count to 0', async () => {
    await sql`update public.action_circles set deleted_at = now() where id = ${CIRCLE}`;
    expect(await countFor(sql, BLUEPRINT)).toBe(0);
  });
});
