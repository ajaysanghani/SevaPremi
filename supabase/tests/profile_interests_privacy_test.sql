-- pgTAP test: P3.1 fix — profile_interests honours profiles.is_public.
--
-- Run with: supabase test db
--
-- A private profile's interests must not be readable through the definer view
-- by anon or by other signed-in members; the owner still sees their own rows.

begin;

create extension if not exists pgtap with schema extensions;

select plan(5);

-- =============================================================================
-- SEED users — handle_new_user auto-creates the matching public.profiles row.
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  -- public member with interests
  ('b1111111-1111-1111-1111-111111111111', 'pi_public@test.local',
   jsonb_build_object('username', 'pi_public')),
  -- private member with interests
  ('b2222222-2222-2222-2222-222222222222', 'pi_private@test.local',
   jsonb_build_object('username', 'pi_private')),
  -- a third member (the snoop)
  ('b3333333-3333-3333-3333-333333333333', 'pi_snoop@test.local',
   jsonb_build_object('username', 'pi_snoop'));

update public.profiles set is_public = false
  where id = 'b2222222-2222-2222-2222-222222222222';

-- A locality to follow (superuser insert bypasses RLS).
insert into public.localities (id, slug, layer, name)
  values ('b9999999-9999-9999-9999-999999999999', 'pi-test-locality', 'locality', 'PI Test Locality')
  on conflict do nothing;

insert into public.user_follows (follower_id, entity_type, entity_id) values
  ('b1111111-1111-1111-1111-111111111111', 'locality', 'b9999999-9999-9999-9999-999999999999'),
  ('b2222222-2222-2222-2222-222222222222', 'locality', 'b9999999-9999-9999-9999-999999999999'),
  -- a private-type follow that must NEVER surface in the view
  ('b1111111-1111-1111-1111-111111111111', 'profile', 'b3333333-3333-3333-3333-333333333333');

-- =============================================================================
-- 1. anon sees the public member's interests
-- =============================================================================
set local role anon;
select ok(
  exists (select 1 from public.profile_interests
          where follower_id = 'b1111111-1111-1111-1111-111111111111'),
  'anon can read a public profile''s interests through the view'
);

-- =============================================================================
-- 2. NEGATIVE — anon cannot see the private member's interests
-- =============================================================================
select ok(
  not exists (select 1 from public.profile_interests
              where follower_id = 'b2222222-2222-2222-2222-222222222222'),
  'anon cannot read a private profile''s interests'
);
reset role;

-- =============================================================================
-- 3. NEGATIVE — another signed-in member cannot see them either
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b3333333-3333-3333-3333-333333333333';
select ok(
  not exists (select 1 from public.profile_interests
              where follower_id = 'b2222222-2222-2222-2222-222222222222'),
  'a signed-in non-owner cannot read a private profile''s interests'
);
reset role;

-- =============================================================================
-- 4. the private owner still sees their own interests
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b2222222-2222-2222-2222-222222222222';
select ok(
  exists (select 1 from public.profile_interests
          where follower_id = 'b2222222-2222-2222-2222-222222222222'),
  'the owner of a private profile sees their own interests'
);
reset role;

-- =============================================================================
-- 5. NEGATIVE — private-type follows (entity_type=profile) never surface
-- =============================================================================
set local role anon;
select ok(
  not exists (select 1 from public.profile_interests where entity_type = 'profile'),
  'profile-type follows are excluded from the view entirely'
);
reset role;

select * from finish();
rollback;
