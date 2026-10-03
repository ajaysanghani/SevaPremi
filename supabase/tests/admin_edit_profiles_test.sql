-- pgTAP test: P3.1 Slice 2b — editorial may edit any profile; a normal
--             signed-in non-owner may not.
--
-- Run with: supabase test db
--
-- is_editorial() recognises the editorial service account
-- (e0000000-0000-0000-0000-000000000001) with no platform_roles row needed.

begin;

create extension if not exists pgtap with schema extensions;

select plan(3);

-- =============================================================================
-- SEED users — handle_new_user auto-creates the matching public.profiles row.
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  -- owner (the edited profile)
  ('a1111111-1111-1111-1111-111111111111', 'ae_owner@test.local',
   jsonb_build_object('username', 'ae_owner')),
  -- a normal signed-in non-owner
  ('a2222222-2222-2222-2222-222222222222', 'ae_stranger@test.local',
   jsonb_build_object('username', 'ae_stranger')),
  -- editorial service account (hardcoded in is_editorial())
  ('e0000000-0000-0000-0000-000000000001', 'editorial@sevapremi.in',
   jsonb_build_object('username', 'ae_editorial'));

-- Baseline display name (as superuser, bypassing RLS).
update public.profiles
  set display_name = 'Owner Original'
  where id = 'a1111111-1111-1111-1111-111111111111';

-- =============================================================================
-- 1. NEGATIVE — a signed-in non-owner cannot update another profile.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a2222222-2222-2222-2222-222222222222';
update public.profiles
  set display_name = 'HACKED'
  where id = 'a1111111-1111-1111-1111-111111111111';
reset role;

select is(
  (select display_name from public.profiles where id = 'a1111111-1111-1111-1111-111111111111'),
  'Owner Original',
  'a signed-in non-owner cannot update another profile (RLS blocks the write)'
);

-- =============================================================================
-- 2. POSITIVE — editorial can update any profile.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'e0000000-0000-0000-0000-000000000001';
update public.profiles
  set display_name = 'Edited by Editorial'
  where id = 'a1111111-1111-1111-1111-111111111111';
reset role;

select is(
  (select display_name from public.profiles where id = 'a1111111-1111-1111-1111-111111111111'),
  'Edited by Editorial',
  'editorial can update any profile'
);

-- =============================================================================
-- 3. POSITIVE — editorial can write bio/tagline (profiles_i18n) on any profile.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'e0000000-0000-0000-0000-000000000001';
insert into public.profiles_i18n (profile_id, locale, bio)
  values ('a1111111-1111-1111-1111-111111111111', 'en', 'Bio written by editorial');
reset role;

select is(
  (select bio from public.profiles_i18n
   where profile_id = 'a1111111-1111-1111-1111-111111111111' and locale = 'en'),
  'Bio written by editorial',
  'editorial can write profiles_i18n on any profile'
);

select * from finish();
rollback;
