/**
 * RLS + RPC tests for P3.12 Slice 6 — blueprint checkout + 3-way Route split.
 *
 * Requires DATABASE_URL pointing at the SevaPremi-Test Supabase instance.
 * Skipped automatically in CI (no DATABASE_URL); run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Coverage (C-series happy path, N-series negatives):
 *   C1  buyer places an order → 3 split rows with the correct snapshot amounts
 *   C2  attach + record(captured) → order 'paid', splits 'settled', entitlement granted
 *   C3  record(captured) again is idempotent (no second entitlement, no error)
 *   N1  an outsider cannot SELECT the buyer's order (RLS)
 *   N2  direct INSERT into blueprint_orders is denied (no write policy)
 *   N3  direct INSERT into blueprint_entitlements is denied (service-role only)
 *   N4  place_order refuses when the designer payout account is not active (Slice 5 gate)
 *   N5  the buyer cannot buy the same blueprint twice (already entitled)
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;
const INSUFFICIENT_PRIVILEGE = '42501';
const RAISE = 'P0001';

const DESIGNER = 'bc600000-0000-0000-0000-000000000001';
const BUYER = 'bc600000-0000-0000-0000-000000000002';
const BUYER2 = 'bc600000-0000-0000-0000-000000000003';
const OUTSIDER = 'bc600000-0000-0000-0000-000000000004';
const NGO = 'bc600000-0000-0000-0000-0000000000f1';
const BP = 'bc600000-0000-0000-0000-0000000000e1'; // the blueprint content
const BP2 = 'bc600000-0000-0000-0000-0000000000e2'; // a second blueprint (N4)

async function ensureProfile(sql: postgres.Sql, id: string, username: string) {
  await sql`insert into public.profiles (id, username) values (${id}, ${username})
            on conflict do nothing`;
}

async function ensureLinkedAccount(
  sql: postgres.Sql,
  ownerKind: string,
  ownerId: string,
  kyc: string,
) {
  await sql`
    insert into public.razorpay_linked_accounts
      (owner_kind, owner_id, kyc_status, status, razorpay_account_id)
    values (${ownerKind}, ${ownerId}, ${kyc}, 'active', ${'acc_' + ownerKind})
    on conflict (owner_kind, owner_id) do update
      set kyc_status = excluded.kyc_status,
          razorpay_account_id = excluded.razorpay_account_id`;
}

async function ensureBlueprint(sql: postgres.Sql, id: string, slug: string) {
  await sql`
    insert into public.content (id, type, slug, author_id, source_lang, visibility, moderation_state, tags_cache)
    values (${id}, 'solution_blueprint', ${slug}, ${DESIGNER}, 'en', 'public', 'visible', '{}')
    on conflict (id) do nothing`;
  await sql`
    insert into public.blueprint_listings
      (blueprint_content_id, pricing_mode, price_paise, ngo_pct, platform_pct, designer_pct, status)
    values (${id}, 'fixed', 50000, 10, 30, 60, 'active')
    on conflict (blueprint_content_id) do nothing`;
  await sql`
    insert into public.blueprint_ngo_options (blueprint_content_id, stakeholder_id, added_by)
    values (${id}, ${NGO}, ${DESIGNER})
    on conflict do nothing`;
}

function asUser(tx: postgres.TransactionSql, userId: string) {
  return tx.unsafe(
    `set local role authenticated; set local "request.jwt.claims" = '{"sub":"${userId}","role":"authenticated"}';`,
  );
}

describe.skipIf(!DB)('RLS/RPC: blueprint checkout', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);
    await ensureProfile(sql, DESIGNER, 'p312-co-designer');
    await ensureProfile(sql, BUYER, 'p312-co-buyer');
    await ensureProfile(sql, BUYER2, 'p312-co-buyer2');
    await ensureProfile(sql, OUTSIDER, 'p312-co-outsider');
    await sql`insert into public.stakeholders (id, name, slug, kind, verified, created_by)
              values (${NGO}, 'Test NGO P312-CO', 'test-ngo-p312-co', 'ngo', true, ${DESIGNER})
              on conflict (id) do nothing`;
    await ensureLinkedAccount(sql, 'designer', DESIGNER, 'activated');
    await ensureLinkedAccount(sql, 'ngo', NGO, 'activated');
    await ensureBlueprint(sql, BP, 'p312-checkout-bp');
    await ensureBlueprint(sql, BP2, 'p312-checkout-bp2');

    // clean any prior run
    await sql`delete from public.blueprint_orders where blueprint_content_id in (${BP}, ${BP2})`;
    await sql`delete from public.blueprint_entitlements where blueprint_content_id in (${BP}, ${BP2})`;
  });

  afterAll(async () => {
    await sql`delete from public.blueprint_orders where blueprint_content_id in (${BP}, ${BP2})`;
    await sql`delete from public.blueprint_entitlements where blueprint_content_id in (${BP}, ${BP2})`;
    await sql`delete from public.blueprint_ngo_options where blueprint_content_id in (${BP}, ${BP2})`;
    await sql`delete from public.blueprint_listings where blueprint_content_id in (${BP}, ${BP2})`;
    await sql`delete from public.content where id in (${BP}, ${BP2})`;
    await sql`delete from public.razorpay_linked_accounts where owner_id in (${DESIGNER}, ${NGO})`;
    await sql`delete from public.stakeholders where id = ${NGO}`;
    await sql.end();
  });

  it('C1: buyer places an order with the correct split snapshot', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, BUYER);
      await tx`select * from public.blueprint_place_order(${BP}::uuid, ${NGO}::uuid, 50000)`;
    });

    const order = await sql<
      {
        id: string;
        status: string;
        amount_paise: number;
        designer_amount_paise: number;
        ngo_amount_paise: number;
        platform_amount_paise: number;
      }[]
    >`select id, status, amount_paise, designer_amount_paise, ngo_amount_paise, platform_amount_paise
        from public.blueprint_orders where buyer_id = ${BUYER} and blueprint_content_id = ${BP}`;
    expect(order).toHaveLength(1);
    expect(order[0]?.status).toBe('created');
    expect(order[0]?.ngo_amount_paise).toBe(5000);
    expect(order[0]?.platform_amount_paise).toBe(15000);
    expect(order[0]?.designer_amount_paise).toBe(30000);

    const splits = await sql<{ payee_kind: string; amount_paise: number }[]>`
      select payee_kind, amount_paise from public.blueprint_payment_splits
      where order_id = ${order[0]!.id} order by payee_kind`;
    expect(splits.map((s) => s.payee_kind)).toEqual(['designer', 'ngo', 'platform']);
  });

  it('C2: attach + record(captured) → paid, settled, entitlement granted', async () => {
    const orderRows = await sql<{ id: string }[]>`
      select id from public.blueprint_orders where buyer_id = ${BUYER} and blueprint_content_id = ${BP}`;
    const orderId = orderRows[0]!.id;

    await sql`select public.blueprint_attach_payment(${orderId}::uuid, 'order_TEST_CO_1')`;
    await sql`select public.blueprint_record_payment('order_TEST_CO_1', 'pay_TEST_CO_1', 'captured', '{}'::jsonb)`;

    const statusRows = await sql<{ status: string }[]>`
      select status from public.blueprint_orders where id = ${orderId}`;
    expect(statusRows[0]?.status).toBe('paid');

    const settled = await sql<{ status: string }[]>`
      select status from public.blueprint_payment_splits where order_id = ${orderId}`;
    expect(settled.every((s) => s.status === 'settled')).toBe(true);

    const ent = await sql<{ source: string }[]>`
      select source from public.blueprint_entitlements
      where buyer_id = ${BUYER} and blueprint_content_id = ${BP}`;
    expect(ent).toHaveLength(1);
    expect(ent[0]?.source).toBe('purchase');
  });

  it('C3: record(captured) is idempotent', async () => {
    await sql`select public.blueprint_record_payment('order_TEST_CO_1', 'pay_TEST_CO_1', 'captured', '{}'::jsonb)`;
    const ent = await sql<{ n: number }[]>`
      select count(*)::int as n from public.blueprint_entitlements
      where buyer_id = ${BUYER} and blueprint_content_id = ${BP}`;
    expect(ent[0]?.n).toBe(1);
  });

  it('N1: an outsider cannot SELECT the buyer order', async () => {
    const rows = await sql.begin(async (tx) => {
      await asUser(tx, OUTSIDER);
      return tx`select id from public.blueprint_orders where blueprint_content_id = ${BP}`;
    });
    expect(rows).toHaveLength(0);
  });

  it('N2: direct INSERT into blueprint_orders is denied', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, BUYER2);
        await tx`insert into public.blueprint_orders
          (order_no, buyer_id, blueprint_content_id, ngo_stakeholder_id, designer_id, pricing_mode,
           amount_paise, ngo_pct, platform_pct, designer_pct,
           ngo_amount_paise, platform_amount_paise, designer_amount_paise)
          values ('HACK1', ${BUYER2}, ${BP}, ${NGO}, ${DESIGNER}, 'fixed',
           50000, 10, 30, 60, 5000, 15000, 30000)`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('N3: direct INSERT into blueprint_entitlements is denied', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, BUYER2);
        await tx`insert into public.blueprint_entitlements (buyer_id, blueprint_content_id, source)
                 values (${BUYER2}, ${BP2}, 'purchase')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('N4: place_order refuses when the designer payout is not active', async () => {
    await ensureLinkedAccount(sql, 'designer', DESIGNER, 'under_review');
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, BUYER2);
        await tx`select * from public.blueprint_place_order(${BP2}::uuid, ${NGO}::uuid, 50000)`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(RAISE);
    await ensureLinkedAccount(sql, 'designer', DESIGNER, 'activated'); // restore
  });

  it('N5: the buyer cannot buy the same blueprint twice', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, BUYER); // already entitled from C2
        await tx`select * from public.blueprint_place_order(${BP}::uuid, ${NGO}::uuid, 50000)`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(RAISE);
  });
});
