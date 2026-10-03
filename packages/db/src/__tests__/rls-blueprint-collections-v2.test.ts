/**
 * RLS tests for blueprint_collections (+ items) (P3.13 Slice 9 / ADR 015).
 *
 * Requires DATABASE_URL → SevaPremi-Test. Skipped automatically in CI; run with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Collections are editorial-curated (write = can_moderate()), publicly readable
 * only when status='active'. We assert the security-critical guarantees:
 *   C1  anon cannot INSERT a collection
 *   C2  a plain (non-moderator) authenticated user cannot INSERT a collection
 *   C3  anon SEES an active collection but NOT a draft one
 *   C4  a plain authenticated user cannot INSERT an item
 *   C5  item visibility inherits the collection (anon sees active's item, not draft's)
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;
const INSUFFICIENT_PRIVILEGE = '42501';

const USER_K1 = '0aa20000-0000-0000-0000-000000000001'; // plain authenticated (non-moderator)
const COLL_ACTIVE = '0aa20000-0000-0000-0000-0000000000c1';
const COLL_DRAFT = '0aa20000-0000-0000-0000-0000000000c2';
const CONTENT_K = '0aa20000-0000-0000-0000-0000000000e1';

function asUser(tx: postgres.TransactionSql, userId: string) {
  return tx.unsafe(
    `set local role authenticated; set local "request.jwt.claims" = '{"sub":"${userId}","role":"authenticated"}';`,
  );
}

describe.skipIf(!DB)('RLS: blueprint_collections', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);
    await sql`insert into public.profiles (id, username) values (${USER_K1}, 'p313-coll-user-k1') on conflict do nothing`;
    await sql`
      insert into public.content (id, type, slug, author_id, source_lang, visibility, moderation_state, tags_cache)
      values (${CONTENT_K}, 'solution_blueprint', 'p313-coll-blueprint-k', ${USER_K1}, 'en', 'public', 'visible', '{}')
      on conflict (id) do nothing
    `;
    // Seed via the raw connection (bypasses RLS) — one active, one draft.
    await sql`delete from public.blueprint_collections where id in (${COLL_ACTIVE}, ${COLL_DRAFT})`;
    await sql`
      insert into public.blueprint_collections (id, slug, title, curated_by, status)
      values
        (${COLL_ACTIVE}, 'p313-coll-active-k', 'Active K', ${USER_K1}, 'active'),
        (${COLL_DRAFT}, 'p313-coll-draft-k', 'Draft K', ${USER_K1}, 'draft')
    `;
    await sql`
      insert into public.blueprint_collection_items (collection_id, blueprint_content_id, added_by)
      values (${COLL_ACTIVE}, ${CONTENT_K}, ${USER_K1}), (${COLL_DRAFT}, ${CONTENT_K}, ${USER_K1})
      on conflict do nothing
    `;
  });

  afterAll(async () => {
    await sql`delete from public.blueprint_collections where id in (${COLL_ACTIVE}, ${COLL_DRAFT})`;
    await sql`delete from public.content where id = ${CONTENT_K}`;
    await sql.end();
  });

  it('C1: anon cannot INSERT a collection', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.blueprint_collections (slug, title, curated_by)
          values ('p313-coll-anon-x', 'x', ${USER_K1})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('C2: a non-moderator authenticated user cannot INSERT a collection', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_K1);
        await tx`
          insert into public.blueprint_collections (slug, title, curated_by)
          values ('p313-coll-user-x', 'x', ${USER_K1})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('C3: anon SEES an active collection but NOT a draft one', async () => {
    const [active, draft] = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      const a = await tx`select 1 from public.blueprint_collections where id = ${COLL_ACTIVE}`;
      const d = await tx`select 1 from public.blueprint_collections where id = ${COLL_DRAFT}`;
      return [a, d];
    });
    expect(active).toHaveLength(1);
    expect(draft).toHaveLength(0);
  });

  it('C4: a non-moderator authenticated user cannot INSERT an item', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, USER_K1);
        await tx`
          insert into public.blueprint_collection_items (collection_id, blueprint_content_id, added_by)
          values (${COLL_ACTIVE}, ${CONTENT_K}, ${USER_K1})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('C5: item visibility inherits the collection (anon sees active item, not draft item)', async () => {
    const [activeItem, draftItem] = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      const a = await tx`
        select 1 from public.blueprint_collection_items
        where collection_id = ${COLL_ACTIVE} and blueprint_content_id = ${CONTENT_K}
      `;
      const d = await tx`
        select 1 from public.blueprint_collection_items
        where collection_id = ${COLL_DRAFT} and blueprint_content_id = ${CONTENT_K}
      `;
      return [a, d];
    });
    expect(activeItem).toHaveLength(1);
    expect(draftItem).toHaveLength(0);
  });
});
