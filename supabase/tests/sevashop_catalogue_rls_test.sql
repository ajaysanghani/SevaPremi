-- pgTAP: SevaShop catalogue (P3.9.3a) RLS, guards, transition functions.
-- Run with: supabase test db  (requires Docker)
--
-- Covers migration 20260614000001_v2_c18_sevashop_catalogue.sql:
--   1  — negative price_paise → CHECK violation
--   2  — anon INSERT merchant → denied
--   3  — bob INSERT merchant owned by alice → denied (with_check)
--   4  — bob cannot SELECT alice's non-approved merchant
--   5  — anon cannot SELECT a draft product
--   6  — anon CAN SELECT an active product
--   7  — owner cannot self-approve their merchant (guard trigger)
--   8  — non-admin cannot call sevashop_merchant_review (function role check)
--   9  — non-owner cannot list a product under someone else's merchant
--   10 — approved-merchant owner CAN list a draft product
--   11 — sevashop admin CAN approve a submitted merchant
--   12 — merchant is verified after admin approval

begin;

create extension if not exists pgtap with schema extensions;

select plan(12);

-- =============================================================================
-- SEED (superuser → bypasses RLS; guard triggers are BEFORE UPDATE only)
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  ('a1111111-1111-1111-1111-111111111111', 'alice-ss@test.local',
   jsonb_build_object('username', 'alice_ss')),
  ('b1111111-1111-1111-1111-111111111111', 'bob-ss@test.local',
   jsonb_build_object('username', 'bob_ss')),
  ('f1111111-1111-1111-1111-111111111111', 'admin-ss@test.local',
   jsonb_build_object('username', 'admin_ss'));

-- admin holds unit_admin_sevashop (self-granted for test isolation)
insert into public.platform_roles (user_id, role, granted_by) values
  ('f1111111-1111-1111-1111-111111111111', 'unit_admin_sevashop',
   'f1111111-1111-1111-1111-111111111111');

insert into public.product_kinds (slug, label) values ('organic-food', 'Organic food');

insert into public.merchants
  (id, slug, owner_profile_id, display_name, status, verified, verified_by, created_by)
values
  ('a8000000-0000-0000-0000-000000000001', 'm-alice-approved',
   'a1111111-1111-1111-1111-111111111111', 'Alice Approved', 'approved', true,
   'f1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111'),
  ('a8000000-0000-0000-0000-000000000002', 'm-alice-submitted',
   'a1111111-1111-1111-1111-111111111111', 'Alice Submitted', 'submitted', false, null,
   'a1111111-1111-1111-1111-111111111111');

insert into public.sevashop_products
  (id, slug, merchant_id, title, price_paise, status, product_kind_slug, created_by)
values
  ('a9000000-0000-0000-0000-000000000001', 'p-active',
   'a8000000-0000-0000-0000-000000000001', 'Active Product', 1000, 'active', 'organic-food',
   'a1111111-1111-1111-1111-111111111111'),
  ('a9000000-0000-0000-0000-000000000002', 'p-draft',
   'a8000000-0000-0000-0000-000000000001', 'Draft Product', 500, 'draft', 'organic-food',
   'a1111111-1111-1111-1111-111111111111');

-- =============================================================================
-- TEST 1: negative price → CHECK violation (23514)
-- =============================================================================
select throws_ok(
  $$ insert into public.sevashop_products (slug, merchant_id, title, price_paise, created_by)
     values ('p-badprice', 'a8000000-0000-0000-0000-000000000001', 'Bad', -5,
             'a1111111-1111-1111-1111-111111111111') $$,
  '23514', null, 'TEST 1: negative price_paise rejected by CHECK');

-- =============================================================================
-- TEST 2: anon INSERT merchant → denied
-- =============================================================================
set local role anon;
select throws_ok(
  $$ insert into public.merchants (slug, owner_profile_id, display_name, created_by)
     values ('m-anon', 'a1111111-1111-1111-1111-111111111111', 'X',
             'a1111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'TEST 2: anon cannot INSERT merchant');
reset role;

-- =============================================================================
-- TEST 3: bob INSERT merchant owned by alice → denied (with_check)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.merchants (slug, owner_profile_id, display_name, created_by)
     values ('m-bob-as-alice', 'a1111111-1111-1111-1111-111111111111', 'X',
             'b1111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'TEST 3: bob cannot INSERT a merchant owned by alice');
reset role;

-- =============================================================================
-- TEST 4: bob cannot SELECT alice's submitted (non-approved) merchant
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
select is(
  (select count(*)::int from public.merchants
   where id = 'a8000000-0000-0000-0000-000000000002'),
  0, 'TEST 4: bob cannot SELECT alice''s non-approved merchant');
reset role;

-- =============================================================================
-- TEST 5: anon cannot SELECT a draft product
-- =============================================================================
set local role anon;
select is(
  (select count(*)::int from public.sevashop_products
   where id = 'a9000000-0000-0000-0000-000000000002'),
  0, 'TEST 5: anon cannot SELECT a draft product');
reset role;

-- =============================================================================
-- TEST 6: anon CAN SELECT an active product
-- =============================================================================
set local role anon;
select is(
  (select count(*)::int from public.sevashop_products
   where id = 'a9000000-0000-0000-0000-000000000001'),
  1, 'TEST 6: anon CAN SELECT an active product');
reset role;

-- =============================================================================
-- TEST 7: owner cannot self-approve their merchant (guard trigger)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ update public.merchants set status = 'approved'
     where id = 'a8000000-0000-0000-0000-000000000002' $$,
  '42501', null, 'TEST 7: owner cannot self-approve (guard trigger)');
reset role;

-- =============================================================================
-- TEST 8: non-admin cannot call sevashop_merchant_review
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ select public.sevashop_merchant_review(
       'a8000000-0000-0000-0000-000000000002', 'approved', null) $$,
  '42501', null, 'TEST 8: non-admin cannot call sevashop_merchant_review');
reset role;

-- =============================================================================
-- TEST 9: non-owner cannot list a product under someone else's merchant
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.sevashop_products
       (slug, merchant_id, title, price_paise, status, created_by)
     values ('p-bob', 'a8000000-0000-0000-0000-000000000001', 'Bob Product', 100, 'draft',
             'b1111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'TEST 9: non-owner cannot list under alice''s merchant');
reset role;

-- =============================================================================
-- TEST 10: approved-merchant owner CAN list a draft product
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
select lives_ok(
  $$ insert into public.sevashop_products
       (slug, merchant_id, title, price_paise, status, created_by)
     values ('p-alice-new', 'a8000000-0000-0000-0000-000000000001', 'Alice New', 200, 'draft',
             'a1111111-1111-1111-1111-111111111111') $$,
  'TEST 10: approved-merchant owner CAN list a draft product');
reset role;

-- =============================================================================
-- TEST 11: sevashop admin CAN approve a submitted merchant
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'f1111111-1111-1111-1111-111111111111';
select lives_ok(
  $$ select public.sevashop_merchant_review(
       'a8000000-0000-0000-0000-000000000002', 'approved', null) $$,
  'TEST 11: sevashop admin CAN approve a submitted merchant');
reset role;

-- =============================================================================
-- TEST 12: merchant is verified after admin approval
-- =============================================================================
select is(
  (select verified from public.merchants
   where id = 'a8000000-0000-0000-0000-000000000002'),
  true, 'TEST 12: merchant verified=true after admin approval');

select * from finish();
rollback;
