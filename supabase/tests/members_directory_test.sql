-- pgTAP test: P3.1 Slice 1 — members_directory view honours
--             user_preferences.privacy_searchable.
--
-- Run with: supabase test db
--
-- The view is the public /members directory. A member is listed when
-- coalesce(privacy_searchable, true) is true:
--   * no preferences row      -> listed (default visible)
--   * privacy_searchable=true  -> listed
--   * privacy_searchable=false -> hidden

begin;

create extension if not exists pgtap with schema extensions;

select plan(4);

-- =============================================================================
-- SEED users — handle_new_user auto-creates the matching public.profiles row.
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  -- A: no preferences row -> default visible
  ('d1111111-1111-1111-1111-111111111111', 'md_a@test.local',
   jsonb_build_object('username', 'md_visible_default')),
  -- B: privacy_searchable = false -> hidden
  ('d2222222-2222-2222-2222-222222222222', 'md_b@test.local',
   jsonb_build_object('username', 'md_hidden')),
  -- C: privacy_searchable = true -> visible
  ('d3333333-3333-3333-3333-333333333333', 'md_c@test.local',
   jsonb_build_object('username', 'md_visible_explicit'));

insert into public.user_preferences (profile_id, privacy_searchable) values
  ('d2222222-2222-2222-2222-222222222222', false),
  ('d3333333-3333-3333-3333-333333333333', true);

-- =============================================================================
-- ASSERT
-- =============================================================================
select ok(
  exists (select 1 from public.members_directory where id = 'd1111111-1111-1111-1111-111111111111'),
  'member with no preferences row is listed (default visible)'
);

select ok(
  not exists (select 1 from public.members_directory where id = 'd2222222-2222-2222-2222-222222222222'),
  'member with privacy_searchable=false is hidden from the directory'
);

select ok(
  exists (select 1 from public.members_directory where id = 'd3333333-3333-3333-3333-333333333333'),
  'member with privacy_searchable=true is listed'
);

-- The view must never expose PII columns (e.g. no email/phone leaking through).
select columns_are(
  'public'::name, 'members_directory'::name,
  array['id', 'username', 'display_name', 'avatar_url', 'personas', 'default_persona', 'primary_locality_id', 'created_at'],
  'members_directory exposes only the public-safe column subset (no PII)'
);

select * from finish();
rollback;
