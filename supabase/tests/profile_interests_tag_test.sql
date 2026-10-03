-- pgTAP test: ADR 008 — profile_interests includes 'tag' entity_type, and tag
-- follows on private profiles remain hidden from visitors.
--
-- Run with: supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select plan(4);

-- =============================================================================
-- SEED
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  ('c1111111-1111-1111-1111-111111111111', 'pit_public@test.local',
   jsonb_build_object('username', 'pit_public')),
  ('c2222222-2222-2222-2222-222222222222', 'pit_private@test.local',
   jsonb_build_object('username', 'pit_private')),
  ('c3333333-3333-3333-3333-333333333333', 'pit_snoop@test.local',
   jsonb_build_object('username', 'pit_snoop'));

update public.profiles set is_public = false
  where id = 'c2222222-2222-2222-2222-222222222222';

-- A tag row to follow
insert into public.tags (id, canonical_tag, status)
  values ('c9999999-9999-9999-9999-999999999999', 'pit-test-tag', 'approved')
  on conflict do nothing;

-- Both users follow the same tag
insert into public.user_follows (follower_id, entity_type, entity_id) values
  ('c1111111-1111-1111-1111-111111111111', 'tag', 'c9999999-9999-9999-9999-999999999999'),
  ('c2222222-2222-2222-2222-222222222222', 'tag', 'c9999999-9999-9999-9999-999999999999');

-- =============================================================================
-- 1. tag entity_type rows ARE returned by the view (public profile, anon)
-- =============================================================================
set local role anon;
select ok(
  exists (
    select 1 from public.profile_interests
    where follower_id = 'c1111111-1111-1111-1111-111111111111'
      and entity_type = 'tag'
  ),
  'anon sees tag follows on a public profile'
);

-- =============================================================================
-- 2. NEGATIVE — anon cannot see a private profile''s tag follows
-- =============================================================================
select ok(
  not exists (
    select 1 from public.profile_interests
    where follower_id = 'c2222222-2222-2222-2222-222222222222'
      and entity_type = 'tag'
  ),
  'anon cannot see tag follows on a private profile'
);
reset role;

-- =============================================================================
-- 3. NEGATIVE — signed-in non-owner cannot see private profile''s tag follows
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'c3333333-3333-3333-3333-333333333333';
select ok(
  not exists (
    select 1 from public.profile_interests
    where follower_id = 'c2222222-2222-2222-2222-222222222222'
      and entity_type = 'tag'
  ),
  'signed-in non-owner cannot see tag follows on a private profile'
);
reset role;

-- =============================================================================
-- 4. the private owner still sees their own tag follows
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'c2222222-2222-2222-2222-222222222222';
select ok(
  exists (
    select 1 from public.profile_interests
    where follower_id = 'c2222222-2222-2222-2222-222222222222'
      and entity_type = 'tag'
  ),
  'owner of a private profile sees their own tag follows'
);
reset role;

select * from finish();
rollback;
