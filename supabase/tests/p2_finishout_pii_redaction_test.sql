-- pgTAP test: P2.0 finish-out — PII redaction pattern
--
-- Run with: supabase test db
--
-- Covers:
--   - redact_email() functional behaviour across edge cases
--   - locality_digest_subscribers_safe inherits row-level RLS
--     (owner sees own row; other users see 0 rows; editorial sees all)
--   - the view returns masked emails (not raw)
--   - the view's column allowlist excludes razorpay_*, unsubscribe_token

begin;

create extension if not exists pgtap with schema extensions;

select plan(11);

-- =============================================================================
-- TESTS 1–5: redact_email() functional cases (no DB state needed)
-- =============================================================================
select is(
  public.redact_email('ajay@10xgrowth.com'),
  'a***@10xgrowth.com',
  'TEST 1: redact_email — typical email, first letter + ***@ + domain'
);

select is(
  public.redact_email(null),
  null,
  'TEST 2: redact_email — null in, null out (no error)'
);

select is(
  public.redact_email(''),
  '',
  'TEST 3: redact_email — empty string passes through unchanged'
);

select is(
  public.redact_email('noatsign'),
  '***',
  'TEST 4: redact_email — invalid email (no @) returns ***'
);

select is(
  public.redact_email('@example.com'),
  '***@example.com',
  'TEST 5: redact_email — empty local part still emits domain'
);

-- =============================================================================
-- SEED users + subscribers
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'pii_alice@test.local',
   jsonb_build_object('username', 'pii_alice')),
  ('22222222-2222-2222-2222-222222222222', 'pii_bob@test.local',
   jsonb_build_object('username', 'pii_bob')),
  -- editorial service-account UUID is hardcoded in is_editorial()
  ('e0000000-0000-0000-0000-000000000001', 'editorial@sevapremi.in',
   jsonb_build_object('username', 'editorial'));

-- Need a locality row to FK against
insert into public.localities (id, name, slug, type) values
  ('30000000-0000-0000-0000-000000000001', 'Test Locality', 'pii-test-locality', 'ward')
on conflict (slug) do nothing;

-- alice subscribes
insert into public.locality_digest_subscribers (email, locality_id, user_id)
values
  ('pii_alice@test.local',
   '30000000-0000-0000-0000-000000000001',
   '11111111-1111-1111-1111-111111111111');

-- bob subscribes (different locality not needed; reuse the same one)
insert into public.locality_digest_subscribers (email, locality_id, user_id)
values
  ('pii_bob@test.local',
   '30000000-0000-0000-0000-000000000001',
   '22222222-2222-2222-2222-222222222222')
on conflict (email, locality_id) do nothing;

-- =============================================================================
-- TEST 6: alice sees ONLY her own row through the safe view (RLS inheritance)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to '11111111-1111-1111-1111-111111111111';
select is(
  (select count(*)::int from public.locality_digest_subscribers_safe),
  1,
  'TEST 6: alice sees exactly 1 row through the safe view (RLS inherited)'
);
reset role;

-- =============================================================================
-- TEST 7: alice's row is masked, not raw
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to '11111111-1111-1111-1111-111111111111';
select is(
  (select email from public.locality_digest_subscribers_safe limit 1),
  'p***@test.local',
  'TEST 7: alice sees her email masked as p***@test.local'
);
reset role;

-- =============================================================================
-- TEST 8: anon CANNOT select from the safe view (no grant)
-- =============================================================================
set local role anon;
select throws_ok(
  $$ select * from public.locality_digest_subscribers_safe $$,
  '42501',
  null,
  'TEST 8: anon CANNOT select locality_digest_subscribers_safe (no grant)'
);
reset role;

-- =============================================================================
-- TEST 9: editorial sees both rows, masked
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'e0000000-0000-0000-0000-000000000001';
select is(
  (select count(*)::int from public.locality_digest_subscribers_safe),
  2,
  'TEST 9: editorial sees both subscribers through the safe view'
);

select is(
  (select count(*)::int from public.locality_digest_subscribers_safe
   where email like '%@test.local' and email like '_***@%'),
  2,
  'TEST 10: editorial sees BOTH emails as masked (1-letter + ***@domain)'
);
reset role;

-- =============================================================================
-- TEST 11: column allowlist — razorpay_* and unsubscribe_token must NOT appear
-- =============================================================================
select is(
  (select count(*)::int from information_schema.columns
   where table_schema = 'public'
     and table_name = 'locality_digest_subscribers_safe'
     and column_name in ('razorpay_customer_id', 'razorpay_plan_id',
                         'razorpay_subscription_id', 'unsubscribe_token')),
  0,
  'TEST 11: safe view column allowlist excludes razorpay_* and unsubscribe_token'
);

-- =============================================================================
-- Finish
-- =============================================================================
select * from finish();
rollback;
