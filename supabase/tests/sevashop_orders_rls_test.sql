-- pgTAP: SevaShop orders + prepaid checkout (P3.9.5) RLS, engine, stock math.
-- Run with: supabase test db  (requires Docker)
--
-- Covers migration 20260615000001_v2_c18_sevashop_orders.sql:
--   1  — direct client INSERT into sevashop_orders → denied (no insert policy)
--   2  — buyer can place an order via sevashop_place_order (pickup)
--   3  — placing reserves stock (qty_reserved += qty)
--   4  — buyer CAN read her own order
--   5  — other user CANNOT read the buyer's order
--   6  — anon CANNOT read the order
--   7  — non-operator CANNOT pack the order (function role check)
--   8  — order_items commission snapshot taken from the active agreement
--   9  — operator (Kendra steward) CAN pack a confirmed order
--   10 — packing converts reservation → sale (qty_on_hand decremented, reserved 0)
--   11 — placing more than available stock → insufficient-stock error
--   12 — payment_splits are NOT readable by the buyer (admin-only)

begin;

create extension if not exists pgtap with schema extensions;

select plan(44);

-- =============================================================================
-- SEED (superuser → bypasses RLS)
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  ('a2222222-2222-2222-2222-222222222222', 'alice-ord@test.local',
   jsonb_build_object('username', 'alice_ord')),
  ('b2222222-2222-2222-2222-222222222222', 'bob-ord@test.local',
   jsonb_build_object('username', 'bob_ord')),
  ('c2222222-2222-2222-2222-222222222222', 'carol-ord@test.local',
   jsonb_build_object('username', 'carol_ord')),  -- Kendra operator
  ('d2222222-2222-2222-2222-222222222222', 'dave-ord@test.local',
   jsonb_build_object('username', 'dave_ord')),    -- merchant A owner
  ('e2222222-2222-2222-2222-222222222222', 'erin-ord@test.local',
   jsonb_build_object('username', 'erin_ord')),    -- merchant B owner
  ('f2222222-2222-2222-2222-222222222222', 'steward-ord@test.local',
   jsonb_build_object('username', 'steward_ord')); -- platform editorial steward

-- steward holds the platform-wide editorial role (NOT a SevaShop unit admin).
insert into public.platform_roles (user_id, role, granted_by) values
  ('f2222222-2222-2222-2222-222222222222', 'steward', 'f2222222-2222-2222-2222-222222222222');

-- A second merchant (B), owned by erin, with its own product (for cross-merchant test).
insert into public.merchants (id, slug, owner_profile_id, display_name, status, verified, created_by)
values ('e8000000-0000-0000-0000-000000000001', 'm-ord-b', 'e2222222-2222-2222-2222-222222222222',
        'Order Merchant B', 'approved', true, 'e2222222-2222-2222-2222-222222222222');

-- Kendra operated by carol.
insert into public.kendras (id, slug, name, steward_profile_id, status, activated_at, created_by)
values ('c8000000-0000-0000-0000-000000000001', 'k-ord', 'Order Test Kendra',
        'c2222222-2222-2222-2222-222222222222', 'active', now(),
        'c2222222-2222-2222-2222-222222222222');

-- Approved merchant owned by dave + an active consignment agreement (10%).
insert into public.merchants (id, slug, owner_profile_id, display_name, status, verified, created_by)
values ('d8000000-0000-0000-0000-000000000001', 'm-ord', 'Order Merchant',
        'd2222222-2222-2222-2222-222222222222', 'approved', true,
        'd2222222-2222-2222-2222-222222222222');

insert into public.merchant_agreements (id, merchant_id, terms_kind, commission_pct, status, created_by)
values ('d8000000-0000-0000-0000-0000000000a1', 'd8000000-0000-0000-0000-000000000001',
        'consignment', 10.00, 'active', 'd2222222-2222-2222-2222-222222222222');

-- Active product priced ₹100.00 (10000 paise), no tax.
insert into public.sevashop_products
  (id, slug, merchant_id, title, price_paise, status, created_by)
values ('e9000000-0000-0000-0000-000000000001', 'p-ord', 'd8000000-0000-0000-0000-000000000001',
        'Order Product', 10000, 'active', 'd2222222-2222-2222-2222-222222222222');

-- 10 on hand at the Kendra, nothing reserved.
insert into public.kendra_inventory
  (kendra_id, product_id, merchant_id, agreement_id, qty_on_hand, qty_reserved, ownership)
values ('c8000000-0000-0000-0000-000000000001', 'e9000000-0000-0000-0000-000000000001',
        'd8000000-0000-0000-0000-000000000001', 'd8000000-0000-0000-0000-0000000000a1', 10, 0, 'merchant');

-- =============================================================================
-- TEST 1: direct client INSERT into sevashop_orders → denied (no insert policy)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a2222222-2222-2222-2222-222222222222';
select throws_ok(
  $$ insert into public.sevashop_orders
       (buyer_id, kendra_id, fulfillment_method, payment_method, created_by)
     values ('a2222222-2222-2222-2222-222222222222', 'c8000000-0000-0000-0000-000000000001',
             'pickup', 'prepaid', 'a2222222-2222-2222-2222-222222222222') $$,
  '42501', null, 'TEST 1: client cannot directly INSERT an order');
reset role;

-- =============================================================================
-- TEST 2: buyer places an order via the engine (pickup, qty 2)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a2222222-2222-2222-2222-222222222222';
select lives_ok(
  $$ select public.sevashop_place_order(
       'c8000000-0000-0000-0000-000000000001', null, 'pickup', 'prepaid',
       'Alice', '+91 98200 20753', null,
       '[{"product_id":"e9000000-0000-0000-0000-000000000001","qty":2}]'::jsonb) $$,
  'TEST 2: buyer CAN place an order via sevashop_place_order');
reset role;

-- =============================================================================
-- TEST 3: placing reserved 2 units
-- =============================================================================
select is(
  (select qty_reserved from public.kendra_inventory
   where product_id = 'e9000000-0000-0000-0000-000000000001'),
  2, 'TEST 3: placing the order reserved 2 units');

-- =============================================================================
-- TEST 4: buyer CAN read her own order
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a2222222-2222-2222-2222-222222222222';
select is(
  (select count(*)::int from public.sevashop_orders
   where buyer_id = 'a2222222-2222-2222-2222-222222222222'),
  1, 'TEST 4: buyer CAN read her own order');
reset role;

-- =============================================================================
-- TEST 5: a different user CANNOT read the buyer's order
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b2222222-2222-2222-2222-222222222222';
select is(
  (select count(*)::int from public.sevashop_orders), 0,
  'TEST 5: another user cannot read the order');
reset role;

-- =============================================================================
-- TEST 6: anon CANNOT read the order
-- =============================================================================
set local role anon;
select is(
  (select count(*)::int from public.sevashop_orders), 0,
  'TEST 6: anon cannot read the order');
reset role;

-- =============================================================================
-- TEST 7: non-operator CANNOT pack (must first confirm the order as superuser)
-- =============================================================================
update public.sevashop_orders set status = 'confirmed', confirmed_at = now()
  where buyer_id = 'a2222222-2222-2222-2222-222222222222';

set local role authenticated;
set local "request.jwt.claim.sub" to 'b2222222-2222-2222-2222-222222222222';
select throws_ok(
  $$ select public.sevashop_order_transition(
       (select id from public.sevashop_orders limit 1), 'packed', null) $$,
  '42501', null, 'TEST 7: non-operator cannot pack an order');
reset role;

-- =============================================================================
-- TEST 8: commission snapshot taken from the active agreement (10%)
-- =============================================================================
select is(
  (select commission_pct_snapshot from public.sevashop_order_items limit 1),
  10.00::numeric, 'TEST 8: order item carries the 10% commission snapshot');

-- =============================================================================
-- TEST 9: operator (Kendra steward) CAN pack a confirmed order
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'c2222222-2222-2222-2222-222222222222';
select lives_ok(
  $$ select public.sevashop_order_transition(
       (select id from public.sevashop_orders limit 1), 'packed', null) $$,
  'TEST 9: Kendra operator CAN pack a confirmed order');
reset role;

-- =============================================================================
-- TEST 10: packing converted reservation → sale (on hand 10→8, reserved 0)
-- =============================================================================
select is(
  (select qty_on_hand || '/' || qty_reserved from public.kendra_inventory
   where product_id = 'e9000000-0000-0000-0000-000000000001'),
  '8/0', 'TEST 10: packing decremented on-hand to 8 and cleared the reservation');

-- =============================================================================
-- TEST 11: placing more than available stock → insufficient-stock error
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a2222222-2222-2222-2222-222222222222';
select throws_ok(
  $$ select public.sevashop_place_order(
       'c8000000-0000-0000-0000-000000000001', null, 'pickup', 'prepaid',
       'Alice', '+91 98200 20753', null,
       '[{"product_id":"e9000000-0000-0000-0000-000000000001","qty":100}]'::jsonb) $$,
  'P0001', null, 'TEST 11: cannot order more than available stock');
reset role;

-- =============================================================================
-- TEST 12: payment_splits are admin-only — buyer cannot read them
-- =============================================================================
insert into public.sevashop_payments (id, order_id, razorpay_order_id, amount_paise, status)
values ('f9000000-0000-0000-0000-000000000001',
        (select id from public.sevashop_orders limit 1), 'order_test_rzp', 20000, 'captured');
insert into public.sevashop_payment_splits (payment_id, payee_kind, amount_paise)
values ('f9000000-0000-0000-0000-000000000001', 'merchant', 18000);

set local role authenticated;
set local "request.jwt.claim.sub" to 'a2222222-2222-2222-2222-222222222222';
select is(
  (select count(*)::int from public.sevashop_payment_splits), 0,
  'TEST 12: buyer cannot read payment splits (admin-only)');
reset role;

-- =============================================================================
-- TEST 13: redact_phone() (shared v2 helper) masks the number to '***' + last 2
-- =============================================================================
select is(
  public.redact_phone('+91 98200 20753'), '***53',
  'TEST 13: redact_phone masks to *** + last 2 chars');
-- and the interior is masked (no original interior digits leak)
select ok(
  public.redact_phone('+91 98200 20753') not like '%982%',
  'TEST 13b: redact_phone masks the interior digits');

-- =============================================================================
-- TEST 14: buyer reading her order via sevashop_orders_safe gets a masked phone
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a2222222-2222-2222-2222-222222222222';
select is(
  (select contact_phone from public.sevashop_orders_safe limit 1), '***53',
  'TEST 14: _safe view exposes only a masked phone');
reset role;

-- =============================================================================
-- TEST 15: sevashop_orders_safe omits shipping_address entirely (allowlist)
-- =============================================================================
select is(
  (select count(*)::int from information_schema.columns
   where table_schema = 'public' and table_name = 'sevashop_orders_safe'
     and column_name = 'shipping_address'),
  0, 'TEST 15: _safe view has no shipping_address column');

-- =============================================================================
-- TEST 16: a platform steward CANNOT read the RAW order table (PII excluded)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'f2222222-2222-2222-2222-222222222222';
select is(
  (select count(*)::int from public.sevashop_orders), 0,
  'TEST 16: steward cannot read raw sevashop_orders (no raw PII)');

-- =============================================================================
-- TEST 17: a platform steward CAN read the redacted _safe view
-- =============================================================================
select is(
  (select contact_phone from public.sevashop_orders_safe limit 1), '***53',
  'TEST 17: steward reads orders via the redacted _safe view');
reset role;

-- =============================================================================
-- TEST 18: merchant B owner CANNOT read merchant A's order items
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'e2222222-2222-2222-2222-222222222222';
select is(
  (select count(*)::int from public.sevashop_order_items), 0,
  'TEST 18: merchant B cannot read merchant A''s order items');
reset role;

-- =============================================================================
-- TEST 19: buyer places a DROP-SHIP order (ADR 012) — no Kendra, delivery only
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a2222222-2222-2222-2222-222222222222';
select lives_ok(
  $$ select public.sevashop_place_order_dropship(
       'delivery', 'Alice', '+91 98200 20753', '12 Test Street, Bengaluru 560001',
       '[{"product_id":"e9000000-0000-0000-0000-000000000001","qty":1}]'::jsonb) $$,
  'TEST 19: buyer CAN place a drop-ship order with no serving Kendra');
reset role;

-- =============================================================================
-- TEST 20: the drop-ship order was created with a NULL kendra_id
-- =============================================================================
select is(
  (select count(*)::int from public.sevashop_orders
   where buyer_id = 'a2222222-2222-2222-2222-222222222222' and kendra_id is null),
  1, 'TEST 20: drop-ship order has kendra_id = NULL');

-- =============================================================================
-- TEST 21: drop-ship placement reserves NO platform stock (reserved stays 0)
-- =============================================================================
select is(
  (select qty_reserved from public.kendra_inventory
   where product_id = 'e9000000-0000-0000-0000-000000000001'),
  0, 'TEST 21: drop-ship placement did not touch kendra_inventory');

-- =============================================================================
-- TEST 22: a Kendra operator CANNOT read the null-Kendra order — carol sees only
--          her Kendra's order, never the drop-ship one (no RLS leak)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'c2222222-2222-2222-2222-222222222222';
select is(
  (select count(*)::int from public.sevashop_orders), 1,
  'TEST 22: operator reads only her Kendra order, not the null-Kendra drop-ship order');
reset role;

-- =============================================================================
-- TEST 23: confirming the order accrued a merchant settlement (net = 18000:
--          ₹200 gross − 10% commission). Fired by the TEST 7 status→confirmed.
-- =============================================================================
select is(
  (select net_payable_paise from public.merchant_settlements limit 1),
  18000, 'TEST 23: settlement accrued at confirm with net = gross − commission');

-- =============================================================================
-- TEST 24: the merchant owner CAN read her own settlement
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'd2222222-2222-2222-2222-222222222222';
select is(
  (select count(*)::int from public.merchant_settlements), 1,
  'TEST 24: merchant owner reads her own settlement');
reset role;

-- =============================================================================
-- TEST 25: a different merchant CANNOT read the settlement
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'e2222222-2222-2222-2222-222222222222';
select is(
  (select count(*)::int from public.merchant_settlements), 0,
  'TEST 25: another merchant cannot read the settlement');
reset role;

-- =============================================================================
-- TEST 26: anon CANNOT read settlements
-- =============================================================================
set local role anon;
select is(
  (select count(*)::int from public.merchant_settlements), 0,
  'TEST 26: anon cannot read merchant settlements');
reset role;

-- =============================================================================
-- TEST 27: a client CANNOT directly INSERT a settlement (ledger is trigger-write
--          only — no INSERT grant/policy → 42501)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'd2222222-2222-2222-2222-222222222222';
select throws_ok(
  $$ insert into public.merchant_settlements
       (merchant_id, gross_paise, net_payable_paise)
     values ('d8000000-0000-0000-0000-000000000001', 10000, 9000) $$,
  '42501', null, 'TEST 27: client cannot directly INSERT a settlement');

-- =============================================================================
-- TEST 28: a client CANNOT directly UPDATE a settlement (no UPDATE grant → 42501)
-- =============================================================================
select throws_ok(
  $$ update public.merchant_settlements set status = 'paid'
       where merchant_id = 'd8000000-0000-0000-0000-000000000001' $$,
  '42501', null, 'TEST 28: client cannot directly UPDATE a settlement');
reset role;

-- =============================================================================
-- TEST 29: mature settlements whose return-window hold has elapsed (accruing→due).
--          Run as the superuser test role with no JWT subject (auth.uid() null =
--          service/cron path); force the hold to have elapsed first.
-- =============================================================================
set local "request.jwt.claim.sub" to '';
update public.merchant_settlements set due_on = now() - interval '1 day'
  where merchant_id = 'd8000000-0000-0000-0000-000000000001';
select is(
  public.sevashop_mature_settlements(), 1,
  'TEST 29: an elapsed accruing settlement matures to due');

-- =============================================================================
-- TEST 30: bundle the merchant's due settlements into a pending payout
-- =============================================================================
select lives_ok(
  $$ select public.sevashop_create_merchant_payout('d8000000-0000-0000-0000-000000000001') $$,
  'TEST 30: due settlements bundle into a merchant payout');

-- =============================================================================
-- TEST 31: the payout carries the net amount (18000) and linked the settlement
-- =============================================================================
select is(
  (select amount_paise from public.payouts limit 1), 18000,
  'TEST 31: payout amount = sum of net_payable_paise');
select is(
  (select count(*)::int from public.merchant_settlements where payout_id is not null), 1,
  'TEST 31b: the settlement is linked to the payout');

-- =============================================================================
-- TEST 32: merchant owner CAN read her own payout
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'd2222222-2222-2222-2222-222222222222';
select is(
  (select count(*)::int from public.payouts), 1,
  'TEST 32: merchant owner reads her own payout');
reset role;

-- =============================================================================
-- TEST 33: anon CANNOT read payouts
-- =============================================================================
set local role anon;
select is(
  (select count(*)::int from public.payouts), 0,
  'TEST 33: anon cannot read payouts');
reset role;

-- =============================================================================
-- TEST 34: client CANNOT directly INSERT a payout (lifecycle-fn write only → 42501)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'd2222222-2222-2222-2222-222222222222';
select throws_ok(
  $$ insert into public.payouts (payee_kind, payee_id, amount_paise)
     values ('merchant', 'd8000000-0000-0000-0000-000000000001', 18000) $$,
  '42501', null, 'TEST 34: client cannot directly INSERT a payout');
reset role;

-- =============================================================================
-- DISPATCH (ADR 012 drop-ship fulfilment). Put the drop-ship order into
-- 'confirmed' so it can be dispatched (superuser; no JWT subject).
-- =============================================================================
set local "request.jwt.claim.sub" to '';
update public.sevashop_orders set status = 'confirmed', confirmed_at = now()
  where kendra_id is null;

-- =============================================================================
-- TEST 36: a merchant has NO base-table read on sevashop_orders (no financial
--          leak — they read only the fulfilment projection function)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'd2222222-2222-2222-2222-222222222222';
select is(
  (select count(*)::int from public.sevashop_orders), 0,
  'TEST 36: selling merchant cannot read the raw orders table (no financials leak)');

-- =============================================================================
-- TEST 37: the selling merchant reads their orders via the fulfilment projection
-- =============================================================================
select cmp_ok(
  (select count(*)::int from public.sevashop_merchant_orders()), '>=', 1,
  'TEST 37: selling merchant reads their orders via sevashop_merchant_orders()');

-- =============================================================================
-- TEST 38: a merchant with NO items on these orders sees none (scoped to caller)
-- =============================================================================
set local "request.jwt.claim.sub" to 'e2222222-2222-2222-2222-222222222222';
select is(
  (select count(*)::int from public.sevashop_merchant_orders()), 0,
  'TEST 38: a merchant with no items on these orders sees none');
reset role;

-- =============================================================================
-- TEST 39: a non-seller, non-admin CANNOT dispatch
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b2222222-2222-2222-2222-222222222222';
select throws_ok(
  $$ select public.sevashop_order_dispatch(
       (select id from public.sevashop_orders where kendra_id is null limit 1), 'TRACK123') $$,
  '42501', null, 'TEST 39: a non-seller cannot dispatch an order');
reset role;

-- =============================================================================
-- TEST 40: the selling merchant CAN dispatch (confirmed → dispatched, + tracking)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'd2222222-2222-2222-2222-222222222222';
select lives_ok(
  $$ select public.sevashop_order_dispatch(
       (select id from public.sevashop_orders where kendra_id is null limit 1), 'TRACK123') $$,
  'TEST 40: the selling merchant can dispatch the order');
reset role;

-- =============================================================================
-- TEST 41: the order is now dispatched and carries the tracking ref
-- =============================================================================
select is(
  (select status || '|' || coalesce(tracking_ref, '') from public.sevashop_orders
    where kendra_id is null limit 1),
  'dispatched|TRACK123', 'TEST 41: order is dispatched with the tracking ref');

-- =============================================================================
-- TEST 42: the selling merchant CAN mark it delivered (dispatched → delivered)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'd2222222-2222-2222-2222-222222222222';
select lives_ok(
  $$ select public.sevashop_order_deliver(
       (select id from public.sevashop_orders where kendra_id is null limit 1)) $$,
  'TEST 42: the selling merchant can mark the order delivered');
reset role;

-- =============================================================================
-- TEST 43: the order is delivered
-- =============================================================================
select is(
  (select status from public.sevashop_orders where kendra_id is null limit 1),
  'delivered', 'TEST 43: order is delivered');

select * from finish();
rollback;
