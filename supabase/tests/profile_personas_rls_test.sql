-- pgTAP test: profiles.personas RLS + CHECK constraint correctness.
-- Run with: supabase test db
--
-- Covers:
--   1. personas column defaults to empty array on new profiles
--   2. owner can SELECT their own personas
--   3. public SELECT returns personas (profile SELECT policy is public)
--   4. NEGATIVE: another authenticated user cannot UPDATE someone else's personas
--   5. NEGATIVE: anon cannot UPDATE personas
--   6. NEGATIVE: inserting an unknown persona key fails the CHECK constraint

begin;

create extension if not exists pgtap with schema extensions;

select plan(7);

-- Seed two auth users (trigger fills profiles with empty personas by default)
insert into auth.users (id, email, raw_user_meta_data)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice_p@test.local',
   jsonb_build_object('username', 'alice_persona_test')),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob_p@test.local',
   jsonb_build_object('username', 'bob_persona_test'));

-- 1. Default personas is empty array
select is(
  (select personas from public.profiles
   where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  array[]::text[],
  'personas defaults to empty array on signup'
);

-- 2. owner can SELECT their own personas
set local role authenticated;
set local "request.jwt.claim.sub" to 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select is(
  (select personas from public.profiles
   where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  array[]::text[],
  'owner can SELECT their own personas column'
);

-- 3. public SELECT: anon can also read personas (profiles_select_public policy)
reset role;
set local role anon;
select is(
  (select personas from public.profiles
   where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  array[]::text[],
  'anon SELECT can read personas (public profile policy)'
);
reset role;

-- 4. NEGATIVE: alice cannot UPDATE bob's personas
set local role authenticated;
set local "request.jwt.claim.sub" to 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
with attempted as (
  update public.profiles
  set personas = array['citizen']::text[]
  where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
  returning 1
)
select is(
  (select count(*)::int from attempted),
  0,
  'NEGATIVE: another user cannot UPDATE someone else''s personas'
);
select is(
  (select personas from public.profiles
   where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  array[]::text[],
  'NEGATIVE: bob''s personas unchanged after alice''s attempt'
);
reset role;

-- 5. NEGATIVE: anon cannot UPDATE personas
set local role anon;
select throws_ok(
  $$ update public.profiles
     set personas = array['citizen']::text[]
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '42501',
  null,
  'NEGATIVE: anon is BLOCKED from updating personas'
);
reset role;

-- 6. NEGATIVE: unknown persona key fails CHECK constraint
set local role authenticated;
set local "request.jwt.claim.sub" to 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select throws_ok(
  $$ update public.profiles
     set personas = array['citizen', 'superadmin']::text[]
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514',
  null,
  'NEGATIVE: unknown persona key fails CHECK constraint'
);
reset role;

select * from finish();
rollback;
