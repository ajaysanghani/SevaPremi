-- pgTAP: SevaShop Kendra fulfilment (P3.9.4a) RLS + kendra_goods_receipt.
-- Run with: supabase test db  (requires Docker)
--
-- Covers migration 20260614000003_v2_kendra_inventory_consignment.sql:
--   1  — anon INSERT kendra → denied (admin write)
--   2  — anon CAN read an active kendra
--   3  — anon cannot read a pending kendra
--   4  — anon cannot read the stock ledger
--   5  — approved merchant CAN create a planned consignment
--   6  — non-owner cannot create a consignment for another merchant
--   7  — non-operator (the merchant) cannot call kendra_goods_receipt
--   8  — the Kendra operator CAN call kendra_goods_receipt
--   9  — inventory qty_on_hand reflects the received qty
--   10 — consignment status becomes 'partial' when received < planned

begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

-- =============================================================================
-- SEED (superuser → bypasses RLS; guard triggers are BEFORE UPDATE only)
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  ('a1111111-1111-1111-1111-111111111111', 'alice-kn@test.local', jsonb_build_object('username','alice_kn')),
  ('b1111111-1111-1111-1111-111111111111', 'bob-kn@test.local',   jsonb_build_object('username','bob_kn')),
  ('f2222222-2222-2222-2222-222222222222', 'op-kn@test.local',    jsonb_build_object('username','op_kn')),
  ('f1111111-1111-1111-1111-111111111111', 'admin-kn@test.local', jsonb_build_object('username','admin_kn'));

insert into public.platform_roles (user_id, role, granted_by) values
  ('f1111111-1111-1111-1111-111111111111', 'unit_admin_sevashop', 'f1111111-1111-1111-1111-111111111111');

insert into public.product_kinds (slug, label) values ('organic-food', 'Organic food');

insert into public.merchants (id, slug, owner_profile_id, display_name, status, verified, created_by)
values ('a8000000-0000-0000-0000-000000000001', 'm-alice-kn',
        'a1111111-1111-1111-1111-111111111111', 'Alice Kn', 'approved', true,
        'a1111111-1111-1111-1111-111111111111');

insert into public.merchant_agreements (id, merchant_id, terms_kind, created_by)
values ('a0000000-0000-0000-0000-0000000000a1', 'a8000000-0000-0000-0000-000000000001',
        'consignment', 'f1111111-1111-1111-1111-111111111111');

insert into public.sevashop_products (id, slug, merchant_id, title, price_paise, status, product_kind_slug, created_by)
values ('a9000000-0000-0000-0000-000000000001', 'p-alice-kn',
        'a8000000-0000-0000-0000-000000000001', 'Mustard oil', 26000, 'active', 'organic-food',
        'a1111111-1111-1111-1111-111111111111');

-- active kendra operated by f2; a pending kendra (not public)
insert into public.kendras (id, slug, name, status, steward_profile_id, created_by) values
  ('ad000000-0000-0000-0000-000000000001', 'k-active', 'Active Kendra', 'active',
   'f2222222-2222-2222-2222-222222222222', 'f1111111-1111-1111-1111-111111111111'),
  ('ad000000-0000-0000-0000-000000000002', 'k-pending', 'Pending Kendra', 'pending',
   'f2222222-2222-2222-2222-222222222222', 'f1111111-1111-1111-1111-111111111111');

-- a planned consignment from alice to the active kendra, with one line (10 planned)
insert into public.merchant_consignments
  (id, merchant_id, kendra_id, agreement_id, status, created_by)
values ('ae000000-0000-0000-0000-000000000001', 'a8000000-0000-0000-0000-000000000001',
        'ad000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-0000000000a1', 'planned',
        'a1111111-1111-1111-1111-111111111111');

insert into public.consignment_lines (id, consignment_id, product_id, qty_planned)
values ('af000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000001',
        'a9000000-0000-0000-0000-000000000001', 10);

-- =============================================================================
-- TEST 1: anon INSERT kendra → denied
-- =============================================================================
set local role anon;
select throws_ok(
  $$ insert into public.kendras (slug, name, created_by)
     values ('k-anon', 'X', 'a1111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'TEST 1: anon cannot INSERT a kendra');
reset role;

-- =============================================================================
-- TEST 2 + 3: anon kendra visibility
-- =============================================================================
set local role anon;
select is(
  (select count(*)::int from public.kendras where id = 'ad000000-0000-0000-0000-000000000001'),
  1, 'TEST 2: anon CAN read an active kendra');
select is(
  (select count(*)::int from public.kendras where id = 'ad000000-0000-0000-0000-000000000002'),
  0, 'TEST 3: anon cannot read a pending kendra');
reset role;

-- =============================================================================
-- TEST 4: anon cannot read the stock ledger
-- =============================================================================
set local role anon;
select is(
  (select count(*)::int from public.kendra_stock_ledger),
  0, 'TEST 4: anon cannot read the stock ledger');
reset role;

-- =============================================================================
-- TEST 5: approved merchant CAN create a planned consignment
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
select lives_ok(
  $$ insert into public.merchant_consignments (merchant_id, kendra_id, status, created_by)
     values ('a8000000-0000-0000-0000-000000000001', 'ad000000-0000-0000-0000-000000000001',
             'planned', 'a1111111-1111-1111-1111-111111111111') $$,
  'TEST 5: approved merchant can create a planned consignment');
reset role;

-- =============================================================================
-- TEST 6: non-owner cannot create a consignment for another merchant
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.merchant_consignments (merchant_id, kendra_id, status, created_by)
     values ('a8000000-0000-0000-0000-000000000001', 'ad000000-0000-0000-0000-000000000001',
             'planned', 'b1111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'TEST 6: non-owner cannot create a consignment for alice');
reset role;

-- =============================================================================
-- TEST 7: non-operator (the merchant) cannot call kendra_goods_receipt
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ select public.kendra_goods_receipt('ae000000-0000-0000-0000-000000000001',
       '[{"line_id":"af000000-0000-0000-0000-000000000001","qty_received":8}]'::jsonb) $$,
  '42501', null, 'TEST 7: a non-operator cannot run goods receipt');
reset role;

-- =============================================================================
-- TEST 8: the Kendra operator CAN run goods receipt
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'f2222222-2222-2222-2222-222222222222';
select lives_ok(
  $$ select public.kendra_goods_receipt('ae000000-0000-0000-0000-000000000001',
       '[{"line_id":"af000000-0000-0000-0000-000000000001","qty_received":8}]'::jsonb) $$,
  'TEST 8: the Kendra operator can run goods receipt');
reset role;

-- =============================================================================
-- TEST 9 + 10: receipt effects
-- =============================================================================
select is(
  (select qty_on_hand from public.kendra_inventory
   where kendra_id = 'ad000000-0000-0000-0000-000000000001'
     and product_id = 'a9000000-0000-0000-0000-000000000001'
     and merchant_id = 'a8000000-0000-0000-0000-000000000001'),
  8, 'TEST 9: inventory qty_on_hand reflects the received qty');

select is(
  (select status from public.merchant_consignments
   where id = 'ae000000-0000-0000-0000-000000000001'),
  'partial', 'TEST 10: consignment status is partial (8 received of 10 planned)');

select * from finish();
rollback;
