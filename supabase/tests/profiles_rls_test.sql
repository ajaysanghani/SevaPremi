-- pgTAP test: profiles RLS is correctly restrictive.
-- Run with: supabase test db
--
-- Covers:
--   1. trigger creates a profile row on auth.users insert
--   2. anon can SELECT public profiles
--   3. owner can UPDATE their own row
--   4. NEGATIVE: a different authenticated user CANNOT update someone else's row
--   5. NEGATIVE: anon cannot INSERT a profile
--   6. NEGATIVE: nobody can DELETE a profile via the API

begin;

create extension if not exists pgtap with schema extensions;

select plan(7);

-- Seed: two auth users (the trigger fills profiles)
insert into auth.users (id, email, raw_user_meta_data)
values
  ('11111111-1111-1111-1111-111111111111', 'alice@test.local',
   jsonb_build_object('username', 'alice_test')),
  ('22222222-2222-2222-2222-222222222222', 'bob@test.local',
   jsonb_build_object('username', 'bob_test'));

-- 1. trigger created profile rows
select is(
  (select count(*)::int from public.profiles
   where id in ('11111111-1111-1111-1111-111111111111',
                '22222222-2222-2222-2222-222222222222')),
  2,
  'handle_new_user trigger creates profile rows on signup'
);

-- 2. anon can SELECT
set local role anon;
select is(
  (select username from public.profiles
   where id = '11111111-1111-1111-1111-111111111111')::text,
  'alice_test',
  'anon can SELECT public profiles'
);

-- 5. anon cannot INSERT
select throws_ok(
  $$ insert into public.profiles (id, username)
     values ('33333333-3333-3333-3333-333333333333', 'mallory') $$,
  '42501',
  null,
  'anon is BLOCKED from INSERT on profiles'
);
reset role;

-- 3. owner can update their own row
set local role authenticated;
set local "request.jwt.claim.sub" to '11111111-1111-1111-1111-111111111111';
update public.profiles set display_name = 'Alice A.'
where id = '11111111-1111-1111-1111-111111111111';
select is(
  (select display_name from public.profiles
   where id = '11111111-1111-1111-1111-111111111111'),
  'Alice A.',
  'owner CAN update their own profile'
);

-- 4. NEGATIVE: alice cannot update bob's row (RLS hides the row → 0 affected)
with attempted as (
  update public.profiles set display_name = 'Hacked'
  where id = '22222222-2222-2222-2222-222222222222'
  returning 1
)
select is(
  (select count(*)::int from attempted),
  0,
  'NEGATIVE: another user CANNOT update someone else''s profile'
);
select is(
  (select display_name from public.profiles
   where id = '22222222-2222-2222-2222-222222222222'),
  'bob_test',
  'NEGATIVE: bob''s display_name is unchanged after alice''s attempt'
);

-- 6. NEGATIVE: nobody can DELETE — no policy exists
select throws_ok(
  $$ delete from public.profiles
     where id = '11111111-1111-1111-1111-111111111111' $$,
  '42501',
  null,
  'NEGATIVE: authenticated user is BLOCKED from DELETE (no policy)'
);
reset role;

select * from finish();
rollback;
