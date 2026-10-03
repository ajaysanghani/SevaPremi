/**
 * RLS + guard tests for profile_facets (P3.13 Slice 6 / ADR 015).
 *
 * Requires DATABASE_URL → SevaPremi-Test. Skipped in CI; run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Coverage:
 *   F1  owner CAN insert their own facet row (happy)
 *   F2  a non-owner non-editorial CANNOT insert a facet for someone else (negative)
 *   F3  a non-owner non-editorial UPDATE no-ops (USING filters the row → unchanged)
 *   F4  anon CANNOT insert a facet (negative)
 *   F5  anon SEES a 'listed' facet but NOT a 'draft' facet
 *   F6  the featured guard blocks a non-editorial member self-featuring
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;
const INSUFFICIENT_PRIVILEGE = '42501';
const RAISE_EXCEPTION = 'P0001';

const USER_A = '0bb20000-0000-0000-0000-000000000081'; // facet owner
const USER_B = '0bb20000-0000-0000-0000-000000000082'; // non-owner, non-editorial

function asUser(tx: postgres.TransactionSql, userId: string) {
  return tx.unsafe(
    `set local role authenticated; set local "request.jwt.claims" = '{"sub":"${userId}","role":"authenticated"}';`,
  );
}

describe.skipIf(!DB)('RLS + guard: profile_facets', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);
    for (const [id, username] of [
      [USER_A, 'p313-facet-owner-a'],
      [USER_B, 'p313-facet-other-b'],
    ] as const) {
      await sql`insert into public.profiles (id, username) values (${id}, ${username}) on conflict do nothing`;
    }
    await sql`delete from public.profile_facets where profile_id = ${USER_A}`;
    // Seed A's LISTED expert facet (for the visibility + featured-guard tests).
    await sql`
      insert into public.profile_facets (profile_id, facet_kind, status, headline, created_by)
      values (${USER_A}, 'expert', 'listed', 'Original headline', ${USER_A})
    `;
  });

  afterAll(async () => {
    await sql`delete from public.profile_facets where profile_id = ${USER_A}`;
    await sql.end();
  });

  it('F1: owner CAN insert their own facet row', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, USER_A);
      await tx`
        insert into public.profile_facets (profile_id, facet_kind, status, created_by)
        values (${USER_A}, 'innovator', 'draft', ${USER_A})
      `;
    });
    const rows = await sql<{ facet_kind: string }[]>`
      select facet_kind from public.profile_facets
      where profile_id = ${USER_A} and facet_kind = 'innovator'
    `;
    expect(rows).toHaveLength(1);
  });

  it('F2: a non-owner CANNOT insert a facet for someone else', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_B);
        await tx`
          insert into public.profile_facets (profile_id, facet_kind, status, created_by)
          values (${USER_A}, 'innovator', 'listed', ${USER_B})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('F3: a non-owner UPDATE no-ops (RLS USING filters the row → headline unchanged)', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, USER_B);
      await tx`
        update public.profile_facets set headline = 'hijacked'
        where profile_id = ${USER_A} and facet_kind = 'expert'
      `;
    });
    const rows = await sql<{ headline: string }[]>`
      select headline from public.profile_facets
      where profile_id = ${USER_A} and facet_kind = 'expert'
    `;
    expect(rows[0]?.headline).toBe('Original headline');
  });

  it('F4: anon CANNOT insert a facet', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.profile_facets (profile_id, facet_kind, status, created_by)
          values (${USER_A}, 'innovator', 'listed', ${USER_A})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('F5: anon SEES a listed facet but NOT a draft facet', async () => {
    const [listed, draft] = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      const l = await tx`
        select 1 from public.profile_facets where profile_id = ${USER_A} and facet_kind = 'expert'
      `;
      const d = await tx`
        select 1 from public.profile_facets where profile_id = ${USER_A} and facet_kind = 'innovator'
      `;
      return [l, d];
    });
    expect(listed).toHaveLength(1); // expert is 'listed'
    expect(draft).toHaveLength(0); // innovator is 'draft' (from F1)
  });

  it('F6: the featured guard blocks a non-editorial member self-featuring', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_A);
        await tx`
          update public.profile_facets set featured = true
          where profile_id = ${USER_A} and facet_kind = 'expert'
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(RAISE_EXCEPTION);
  });
});
