-- pgTAP test: profile_places.kind widen (ADR 017).
-- Run with: supabase test db  (requires Docker)
-- Targets 20260706000001_p4_profile_places_kind_widen.
--
-- Covers:
--   profile_places — new aspirational kinds insert under owner RLS;
--                    unknown kind still rejected (23514);
--                    legacy kinds unaffected;
--                    profile_places_safe redacts coordinates for new kinds.

begin;

create extension if not exists pgtap with schema extensions;

select plan(6);

-- =============================================================================
-- SEED: auth.users (trigger fills public.profiles)
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  ('c2222222-2222-2222-2222-222222222222', 'chitra-pw@test.local',
   jsonb_build_object('username', 'chitra_pw')),
  ('d2222222-2222-2222-2222-222222222222', 'dinesh-pw@test.local',
   jsonb_build_object('username', 'dinesh_pw'));

-- =============================================================================
-- Owner inserts with the widened kinds
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'c2222222-2222-2222-2222-222222222222';

-- 1. want_to_transform accepted
select lives_ok(
  $$ insert into public.profile_places (profile_id, kind, title, lat, lng, is_public)
     values ('c2222222-2222-2222-2222-222222222222', 'want_to_transform',
             'Yemalur lake belt', 12.9432, 77.6738, true) $$,
  'profile_places: owner inserts kind=want_to_transform'
);

-- 2. aspire_to_visit + volunteer_target accepted
select lives_ok(
  $$ insert into public.profile_places (profile_id, kind, title)
     values ('c2222222-2222-2222-2222-222222222222', 'aspire_to_visit', 'Auroville'),
            ('c2222222-2222-2222-2222-222222222222', 'volunteer_target', 'Hiware Bazar') $$,
  'profile_places: owner inserts aspire_to_visit + volunteer_target'
);

-- 3. Legacy kind still accepted (superset widen, nothing narrowed)
select lives_ok(
  $$ insert into public.profile_places (profile_id, kind, title)
     values ('c2222222-2222-2222-2222-222222222222', 'vacation', 'Coorg homestay') $$,
  'profile_places: legacy kind=vacation still accepted'
);

-- 4. NEGATIVE: unknown kind still rejected by the CHECK
select throws_ok(
  $$ insert into public.profile_places (profile_id, kind, title)
     values ('c2222222-2222-2222-2222-222222222222', 'teleport_target', 'Nope') $$,
  '23514',
  null,
  'profile_places: unknown kind fails the widened CHECK'
);
reset role;

-- =============================================================================
-- Safe view: new-kind public rows stay coordinate-redacted (HR10)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'd2222222-2222-2222-2222-222222222222';

-- 5. Non-owner sees the public want_to_transform row through the safe view
select is(
  (select count(*)::int from public.profile_places_safe
   where profile_id = 'c2222222-2222-2222-2222-222222222222'
     and kind = 'want_to_transform'),
  1,
  'profile_places_safe: public want_to_transform row visible to others'
);

-- 6. …with coordinates coarsened, never raw
select ok(
  (select lat is distinct from 12.9432 and lng is distinct from 77.6738
   from public.profile_places_safe
   where profile_id = 'c2222222-2222-2222-2222-222222222222'
     and kind = 'want_to_transform'),
  'profile_places_safe: coordinates redacted for new-kind rows'
);
reset role;

select * from finish();
rollback;
