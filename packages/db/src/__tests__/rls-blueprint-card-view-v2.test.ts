/**
 * RLS tests for blueprint_card_view (P3.13 Slice 0 / ADR 015).
 *
 * The view is security_invoker = true, so it must inherit the row-level
 * visibility of the underlying content table — a hidden blueprint must NOT leak
 * through the view to anon, and a public+verified one must.
 *
 * Requires DATABASE_URL pointing at the SevaPremi-Test Supabase instance.
 * Skipped automatically in CI (no DATABASE_URL); run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Coverage:
 *   V1  anon CAN SELECT a public, active, verified blueprint via the view (happy)
 *   V2  anon CANNOT SELECT a moderation-hidden blueprint via the view (negative — content RLS)
 *   V3  is_verified reflects verified_at on the visible row
 *   V4  anon CANNOT SELECT a public+visible DRAFT blueprint via the view (negative — view filter)
 *   V5  view masks pricing when the listing is not active (draft/archived → listing_status='none')
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

const USER_A = '0bb20000-0000-0000-0000-000000000051'; // author
const CONTENT_PUB = '0bb20000-0000-0000-0000-0000000000c1'; // public + active + verified
const CONTENT_HIDDEN = '0bb20000-0000-0000-0000-0000000000c2'; // moderation_state='hidden'
const CONTENT_DRAFT = '0bb20000-0000-0000-0000-0000000000c3'; // public + visible but workflow_state='draft'

async function ensureProfile(sql: postgres.Sql, id: string, username: string) {
  await sql`
    insert into public.profiles (id, username)
    values (${id}, ${username})
    on conflict do nothing
  `;
}

async function ensureBlueprint(
  sql: postgres.Sql,
  id: string,
  authorId: string,
  slug: string,
  moderationState: string,
  verified: boolean,
  workflowState = 'active',
) {
  await sql`
    insert into public.content (
      id, type, slug, author_id, source_lang, visibility, moderation_state, tags_cache
    )
    values (
      ${id}, 'solution_blueprint', ${slug}, ${authorId}, 'en', 'public', ${moderationState}, '{}'
    )
    on conflict (id) do nothing
  `;
  await sql`
    insert into public.solution_blueprint_details (
      content_id, workflow_state, verified_at, adopted_count, action_circle_count
    )
    values (
      ${id}, ${workflowState}, ${verified ? sql`now()` : null}, 3, 2
    )
    on conflict (content_id) do nothing
  `;
  await sql`
    insert into public.content_i18n (content_id, locale, title, summary_md)
    values (${id}, 'en', ${'Card view blueprint ' + slug}, 'Summary.')
    on conflict (content_id, locale) do nothing
  `;
}

describe.skipIf(!DB)('RLS: blueprint_card_view', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);
    await ensureProfile(sql, USER_A, 'p313-cardview-author');
    await ensureBlueprint(sql, CONTENT_PUB, USER_A, 'p313-card-public', 'visible', true);
    await ensureBlueprint(sql, CONTENT_HIDDEN, USER_A, 'p313-card-hidden', 'hidden', false);
    await ensureBlueprint(sql, CONTENT_DRAFT, USER_A, 'p313-card-draft', 'visible', false, 'draft');
    // CONTENT_PUB carries a *draft* listing — the view must mask its pricing so the
    // public gallery never shows a price for a listing that isn't on sale.
    await sql`
      insert into public.blueprint_listings (blueprint_content_id, pricing_mode, price_paise, status)
      values (${CONTENT_PUB}, 'fixed', 50000, 'draft')
      on conflict (blueprint_content_id) do nothing
    `;
  });

  afterAll(async () => {
    await sql`delete from public.content_i18n where content_id in (${CONTENT_PUB}, ${CONTENT_HIDDEN}, ${CONTENT_DRAFT})`;
    await sql`delete from public.solution_blueprint_details where content_id in (${CONTENT_PUB}, ${CONTENT_HIDDEN}, ${CONTENT_DRAFT})`;
    await sql`delete from public.content where id in (${CONTENT_PUB}, ${CONTENT_HIDDEN}, ${CONTENT_DRAFT})`;
    await sql.end();
  });

  it('V1: anon CAN SELECT a public, active, verified blueprint via the view', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      return tx<{ content_id: string; is_verified: boolean }[]>`
        select content_id, is_verified from public.blueprint_card_view
        where content_id = ${CONTENT_PUB}
      `;
    });
    expect(rows).toHaveLength(1);
  });

  it('V2: anon CANNOT SELECT a moderation-hidden blueprint via the view', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      return tx<{ content_id: string }[]>`
        select content_id from public.blueprint_card_view
        where content_id = ${CONTENT_HIDDEN}
      `;
    });
    expect(rows).toHaveLength(0);
  });

  it('V3: is_verified reflects verified_at on the visible row', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      return tx<{ is_verified: boolean }[]>`
        select is_verified from public.blueprint_card_view
        where content_id = ${CONTENT_PUB}
      `;
    });
    expect(rows[0]?.is_verified).toBe(true);
  });

  it('V4: anon CANNOT SELECT a public+visible DRAFT blueprint via the view', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      return tx<{ content_id: string }[]>`
        select content_id from public.blueprint_card_view
        where content_id = ${CONTENT_DRAFT}
      `;
    });
    expect(rows).toHaveLength(0);
  });

  it('V5: view masks pricing when the listing is not active (draft → no price leaked)', async () => {
    const rows = await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      return tx<
        { pricing_mode: string | null; price_paise: number | null; listing_status: string }[]
      >`
        select pricing_mode, price_paise, listing_status from public.blueprint_card_view
        where content_id = ${CONTENT_PUB}
      `;
    });
    expect(rows[0]?.pricing_mode).toBeNull();
    expect(rows[0]?.price_paise).toBeNull();
    expect(rows[0]?.listing_status).toBe('none');
  });
});
