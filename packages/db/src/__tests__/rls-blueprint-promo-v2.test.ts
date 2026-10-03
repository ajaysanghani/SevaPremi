/**
 * RLS + RPC tests for P3.12 Slice 7 — blueprint promo codes.
 *
 * Requires DATABASE_URL pointing at the SevaPremi-Test Supabase instance.
 * Skipped automatically in CI (no DATABASE_URL); run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Coverage:
 *   C1  flat promo applied → buyer pays (list_price - discount), NGO + platform unchanged
 *   C2  pct promo applied → correct percentage of designer share
 *   C3  uses_count incremented atomically after each redemption
 *   N1  promo with designer_optin_required=true rejected on a non-opted-in listing
 *   N2  expired promo is rejected
 *   N3  promo at max_uses is rejected (double-spend guard)
 *   N4  flat discount larger than designer share is capped (designer ≥ 0, never negative)
 *   N5  direct INSERT into blueprint_promo_codes is denied (no client write policy)
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;
const INSUFFICIENT_PRIVILEGE = '42501';
const RAISE = 'P0001';
const INVALID_INPUT = '22023';

// Stable UUIDs — bc7xxxxx prefix to avoid collisions with other test files.
const DESIGNER = 'bc700000-0000-0000-0000-000000000001';
const BUYER = 'bc700000-0000-0000-0000-000000000002';
const BUYER2 = 'bc700000-0000-0000-0000-000000000003';
const OUTSIDER = 'bc700000-0000-0000-0000-000000000004';
const NGO = 'bc700000-0000-0000-0000-0000000000f1';
// Blueprints
const BP_OPTIN = 'bc700000-0000-0000-0000-0000000000e1'; // promo_opt_in = true
const BP_OPTOUT = 'bc700000-0000-0000-0000-0000000000e2'; // promo_opt_in = false
// Promo code ids — set at insert time so teardown is reliable
const PROMO_FLAT = 'bc700000-0000-0000-0000-000000000a01';
const PROMO_PCT = 'bc700000-0000-0000-0000-000000000a02';
const PROMO_EXPIRED = 'bc700000-0000-0000-0000-000000000a03';
const PROMO_MAXONE = 'bc700000-0000-0000-0000-000000000a04'; // max_uses = 1
const PROMO_HUGE_FLAT = 'bc700000-0000-0000-0000-000000000a05'; // discount > designer share

async function ensureProfile(sql: postgres.Sql, id: string, username: string) {
  await sql`insert into public.profiles (id, username) values (${id}, ${username})
            on conflict do nothing`;
}

async function ensureLinkedAccount(sql: postgres.Sql, ownerKind: string, ownerId: string) {
  await sql`
    insert into public.razorpay_linked_accounts
      (owner_kind, owner_id, kyc_status, status, razorpay_account_id)
    values (${ownerKind}, ${ownerId}, 'activated', 'active', ${'acc_promo_' + ownerKind})
    on conflict (owner_kind, owner_id) do update
      set kyc_status = 'activated', status = 'active',
          razorpay_account_id = ${'acc_promo_' + ownerKind}`;
}

async function ensureBlueprint(sql: postgres.Sql, id: string, slug: string, promoOptIn: boolean) {
  await sql`
    insert into public.content (id, type, slug, author_id, source_lang, visibility, moderation_state, tags_cache)
    values (${id}, 'solution_blueprint', ${slug}, ${DESIGNER}, 'en', 'public', 'visible', '{}')
    on conflict (id) do nothing`;
  await sql`
    insert into public.blueprint_listings
      (blueprint_content_id, pricing_mode, price_paise, ngo_pct, platform_pct, designer_pct, promo_opt_in, status)
    values (${id}, 'fixed', 50000, 10, 30, 60, ${promoOptIn}, 'active')
    on conflict (blueprint_content_id) do update set promo_opt_in = ${promoOptIn}`;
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

describe.skipIf(!DB)('RLS/RPC: blueprint promo codes', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);

    // Profiles
    await ensureProfile(sql, DESIGNER, 'p312-promo-designer');
    await ensureProfile(sql, BUYER, 'p312-promo-buyer');
    await ensureProfile(sql, BUYER2, 'p312-promo-buyer2');
    await ensureProfile(sql, OUTSIDER, 'p312-promo-outsider');

    // NGO stakeholder
    await sql`insert into public.stakeholders (id, name, slug, kind, verified, created_by)
              values (${NGO}, 'Test NGO P312-Promo', 'test-ngo-p312-promo', 'ngo', true, ${DESIGNER})
              on conflict (id) do nothing`;

    // Linked accounts
    await ensureLinkedAccount(sql, 'designer', DESIGNER);
    await ensureLinkedAccount(sql, 'ngo', NGO);

    // Blueprints
    await ensureBlueprint(sql, BP_OPTIN, 'p312-promo-bp-optin', true);
    await ensureBlueprint(sql, BP_OPTOUT, 'p312-promo-bp-optout', false);

    // Promo codes — insert with stable ids so teardown is deterministic
    // 50000 paise listing: ngo=5000, platform=15000, designer=30000

    // FLAT: ₹50 (5000 paise) off the designer share
    await sql`
      insert into public.blueprint_promo_codes
        (id, code, discount_kind, discount_value, designer_optin_required,
         valid_from, valid_to, max_uses)
      values (${PROMO_FLAT}, 'TEST-FLAT-P312',
              'flat', 5000, true,
              now() - interval '1 hour', now() + interval '24 hours', null)
      on conflict (id) do nothing`;

    // PCT: 20% of designer share (30000 * 0.2 = 6000 paise)
    await sql`
      insert into public.blueprint_promo_codes
        (id, code, discount_kind, discount_value, designer_optin_required,
         valid_from, valid_to, max_uses)
      values (${PROMO_PCT}, 'TEST-PCT-P312',
              'pct', 20, true,
              now() - interval '1 hour', now() + interval '24 hours', null)
      on conflict (id) do nothing`;

    // EXPIRED
    await sql`
      insert into public.blueprint_promo_codes
        (id, code, discount_kind, discount_value, designer_optin_required,
         valid_from, valid_to, max_uses)
      values (${PROMO_EXPIRED}, 'TEST-EXPIRED-P312',
              'flat', 5000, true,
              now() - interval '48 hours', now() - interval '1 hour', null)
      on conflict (id) do nothing`;

    // MAX_USES=1 (used once = exhausted after first redemption)
    await sql`
      insert into public.blueprint_promo_codes
        (id, code, discount_kind, discount_value, designer_optin_required,
         valid_from, valid_to, max_uses, uses_count)
      values (${PROMO_MAXONE}, 'TEST-MAXONE-P312',
              'flat', 5000, true,
              now() - interval '1 hour', now() + interval '24 hours', 1, 0)
      on conflict (id) do nothing`;

    // HUGE FLAT: ₹5000 (500000 paise) — far exceeds designer share of 30000
    await sql`
      insert into public.blueprint_promo_codes
        (id, code, discount_kind, discount_value, designer_optin_required,
         valid_from, valid_to, max_uses)
      values (${PROMO_HUGE_FLAT}, 'TEST-HUGE-P312',
              'flat', 500000, true,
              now() - interval '1 hour', now() + interval '24 hours', null)
      on conflict (id) do nothing`;

    // Clean any leftover orders from a prior run
    await sql`delete from public.blueprint_orders
              where blueprint_content_id in (${BP_OPTIN}, ${BP_OPTOUT})`;
    await sql`delete from public.blueprint_entitlements
              where blueprint_content_id in (${BP_OPTIN}, ${BP_OPTOUT})`;
  });

  afterAll(async () => {
    await sql`delete from public.blueprint_orders
              where blueprint_content_id in (${BP_OPTIN}, ${BP_OPTOUT})`;
    await sql`delete from public.blueprint_entitlements
              where blueprint_content_id in (${BP_OPTIN}, ${BP_OPTOUT})`;
    await sql`delete from public.blueprint_promo_codes
              where id in (${PROMO_FLAT}, ${PROMO_PCT}, ${PROMO_EXPIRED}, ${PROMO_MAXONE}, ${PROMO_HUGE_FLAT})`;
    await sql`delete from public.blueprint_ngo_options
              where blueprint_content_id in (${BP_OPTIN}, ${BP_OPTOUT})`;
    await sql`delete from public.blueprint_listings
              where blueprint_content_id in (${BP_OPTIN}, ${BP_OPTOUT})`;
    await sql`delete from public.content where id in (${BP_OPTIN}, ${BP_OPTOUT})`;
    await sql`delete from public.razorpay_linked_accounts
              where owner_id in (${DESIGNER}, ${NGO})`;
    await sql`delete from public.stakeholders where id = ${NGO}`;
    await sql.end();
  });

  it('C1: flat promo — buyer pays list_price minus discount; NGO + platform unchanged', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, BUYER);
      await tx`select * from public.blueprint_place_order(
                 ${BP_OPTIN}::uuid, ${NGO}::uuid, 50000, 'TEST-FLAT-P312')`;
    });

    const [order] = await sql<
      {
        amount_paise: number;
        list_price_paise: number;
        discount_paise: number;
        ngo_amount_paise: number;
        platform_amount_paise: number;
        designer_amount_paise: number;
        promo_code: string;
      }[]
    >`select amount_paise, list_price_paise, discount_paise,
             ngo_amount_paise, platform_amount_paise, designer_amount_paise, promo_code
        from public.blueprint_orders
       where buyer_id = ${BUYER} and blueprint_content_id = ${BP_OPTIN}`;

    // list_price = 50000; flat discount = 5000 (off designer only)
    expect(order?.list_price_paise).toBe(50000);
    expect(order?.discount_paise).toBe(5000);
    expect(order?.amount_paise).toBe(45000); // buyer pays 45000
    // NGO + platform computed from the FULL list price (unchanged by promo)
    expect(order?.ngo_amount_paise).toBe(5000); // 10% of 50000
    expect(order?.platform_amount_paise).toBe(15000); // 30% of 50000
    expect(order?.designer_amount_paise).toBe(25000); // 30000 - 5000 discount
    expect(order?.promo_code).toBe('TEST-FLAT-P312');
    // sum constraint: 5000 + 15000 + 25000 = 45000 = amount_paise ✓
    expect(
      order!.ngo_amount_paise + order!.platform_amount_paise + order!.designer_amount_paise,
    ).toBe(order?.amount_paise);
  });

  it('C2: pct promo — 20% of designer share applied; NGO + platform unchanged', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, BUYER2);
      await tx`select * from public.blueprint_place_order(
                 ${BP_OPTIN}::uuid, ${NGO}::uuid, 50000, 'TEST-PCT-P312')`;
    });

    const [order] = await sql<
      {
        amount_paise: number;
        list_price_paise: number;
        discount_paise: number;
        ngo_amount_paise: number;
        platform_amount_paise: number;
        designer_amount_paise: number;
      }[]
    >`select amount_paise, list_price_paise, discount_paise,
             ngo_amount_paise, platform_amount_paise, designer_amount_paise
        from public.blueprint_orders
       where buyer_id = ${BUYER2} and blueprint_content_id = ${BP_OPTIN}`;

    // designer base = 30000; 20% of 30000 = 6000 discount
    expect(order?.list_price_paise).toBe(50000);
    expect(order?.discount_paise).toBe(6000);
    expect(order?.amount_paise).toBe(44000); // 50000 - 6000
    expect(order?.ngo_amount_paise).toBe(5000); // unchanged
    expect(order?.platform_amount_paise).toBe(15000); // unchanged
    expect(order?.designer_amount_paise).toBe(24000); // 30000 - 6000
    expect(
      order!.ngo_amount_paise + order!.platform_amount_paise + order!.designer_amount_paise,
    ).toBe(order?.amount_paise);
  });

  it('C3: uses_count incremented after each redemption', async () => {
    const [before] = await sql<{ uses_count: number }[]>`
      select uses_count from public.blueprint_promo_codes where id = ${PROMO_FLAT}`;
    // C1 redeemed FLAT once
    expect(before?.uses_count).toBe(1);

    const [pct] = await sql<{ uses_count: number }[]>`
      select uses_count from public.blueprint_promo_codes where id = ${PROMO_PCT}`;
    // C2 redeemed PCT once
    expect(pct?.uses_count).toBe(1);
  });

  it('N1: promo with designer_optin_required=true rejected on non-opted-in blueprint', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, BUYER);
        // BP_OPTOUT has promo_opt_in = false
        await tx`select * from public.blueprint_place_order(
                   ${BP_OPTOUT}::uuid, ${NGO}::uuid, 50000, 'TEST-FLAT-P312')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(RAISE);
  });

  it('N2: expired promo code is rejected', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, BUYER);
        await tx`select * from public.blueprint_place_order(
                   ${BP_OPTIN}::uuid, ${NGO}::uuid, 50000, 'TEST-EXPIRED-P312')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INVALID_INPUT);
  });

  it('N3: promo at max_uses=1 rejected on second attempt (double-spend guard)', async () => {
    // First use succeeds
    await sql.begin(async (tx) => {
      await asUser(tx, BUYER);
      await tx`select * from public.blueprint_place_order(
                 ${BP_OPTIN}::uuid, ${NGO}::uuid, 50000, 'TEST-MAXONE-P312')`;
    });

    const [row] = await sql<{ uses_count: number }[]>`
      select uses_count from public.blueprint_promo_codes where id = ${PROMO_MAXONE}`;
    expect(row?.uses_count).toBe(1);

    // Second use by a different buyer must fail — max_uses reached.
    let errorCode: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, BUYER2);
        await tx`select * from public.blueprint_place_order(
                   ${BP_OPTIN}::uuid, ${NGO}::uuid, 50000, 'TEST-MAXONE-P312')`;
      });
    } catch (err: unknown) {
      errorCode = (err as { code?: string }).code;
    }
    expect(errorCode).toBe(RAISE);
    // uses_count must not have incremented past max_uses
    const [rowAfter] = await sql<{ uses_count: number }[]>`
      select uses_count from public.blueprint_promo_codes where id = ${PROMO_MAXONE}`;
    expect(rowAfter?.uses_count).toBe(1);
  });

  it('N4: flat discount larger than designer share is capped (designer = 0, never negative)', async () => {
    // TEST-HUGE-P312 has discount_value = 500000 (₹5000), designer share = 30000
    await sql.begin(async (tx) => {
      await asUser(tx, OUTSIDER);
      await tx`select * from public.blueprint_place_order(
                 ${BP_OPTIN}::uuid, ${NGO}::uuid, 50000, 'TEST-HUGE-P312')`;
    });

    const [order] = await sql<
      {
        discount_paise: number;
        designer_amount_paise: number;
        amount_paise: number;
        ngo_amount_paise: number;
        platform_amount_paise: number;
      }[]
    >`select discount_paise, designer_amount_paise, amount_paise,
             ngo_amount_paise, platform_amount_paise
        from public.blueprint_orders
       where buyer_id = ${OUTSIDER} and blueprint_content_id = ${BP_OPTIN}`;

    // Discount capped at designer share (30000), not the raw 500000
    expect(order?.discount_paise).toBe(30000);
    expect(order?.designer_amount_paise).toBe(0); // never negative
    expect(order?.ngo_amount_paise).toBe(5000); // unchanged
    expect(order?.platform_amount_paise).toBe(15000); // unchanged
    expect(order?.amount_paise).toBe(20000); // 50000 - 30000
    // Split constraint: 5000 + 15000 + 0 = 20000 = amount_paise ✓
    expect(
      order!.ngo_amount_paise + order!.platform_amount_paise + order!.designer_amount_paise,
    ).toBe(order?.amount_paise);
  });

  it('N5: direct INSERT into blueprint_promo_codes is denied (no write policy)', async () => {
    let errorCode: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, BUYER);
        await tx`
          insert into public.blueprint_promo_codes
            (code, discount_kind, discount_value, designer_optin_required,
             valid_from, valid_to)
          values ('HACK1234', 'flat', 100, true, now(), now() + interval '1 day')`;
      });
    } catch (err: unknown) {
      errorCode = (err as { code?: string }).code;
    }
    expect(errorCode).toBe(INSUFFICIENT_PRIVILEGE);
  });
});
