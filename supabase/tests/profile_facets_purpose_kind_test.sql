-- pgTAP test: profile_facets.facet_kind widen (ADR 018).
-- Run with: supabase test db  (requires Docker)
-- Targets 20260707000001_p4_profile_facets_purpose_kind.
--
-- Covers:
--   profile_facets — purpose row round-trips under owner RLS;
--                    non-owner and anon cannot read a draft purpose row;
--                    non-owner UPDATE is a silent no-op (RLS USING filters);
--                    listed purpose row becomes readable (status = master switch);
--                    legacy kinds unaffected;
--                    unknown facet_kind still rejected (23514).

begin;

create extension if not exists pgtap with schema extensions;

select plan(10);

-- =============================================================================
-- SEED: auth.users (trigger fills public.profiles)
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  ('e3333333-3333-3333-3333-333333333333', 'esha-pf@test.local',
   jsonb_build_object('username', 'esha_pf')),
  ('f3333333-3333-3333-3333-333333333333', 'farid-pf@test.local',
   jsonb_build_object('username', 'farid_pf'));

-- =============================================================================
-- Owner: purpose row round-trip + legacy kind + CHECK negative
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'e3333333-3333-3333-3333-333333333333';

-- 1. purpose draft row accepted under owner RLS
select lives_ok(
  $$ insert into public.profile_facets (profile_id, facet_kind, status, data, created_by)
     values ('e3333333-3333-3333-3333-333333333333', 'purpose', 'draft',
             '{"identity_extras": {"life_purpose": "Clean lakes for every ward",
                                   "occupation": "Water engineer"},
               "visibility": {"identity_extras": "public"}}'::jsonb,
             'e3333333-3333-3333-3333-333333333333') $$,
  'profile_facets: owner inserts a purpose draft row'
);

-- 2. …and reads its data back intact (round-trip)
select is(
  (select data->'identity_extras'->>'life_purpose' from public.profile_facets
   where profile_id = 'e3333333-3333-3333-3333-333333333333'
     and facet_kind = 'purpose'),
  'Clean lakes for every ward',
  'profile_facets: purpose data jsonb round-trips for the owner'
);

-- 3. Legacy kind still accepted (superset widen, nothing narrowed)
select lives_ok(
  $$ insert into public.profile_facets (profile_id, facet_kind, created_by)
     values ('e3333333-3333-3333-3333-333333333333', 'expert',
             'e3333333-3333-3333-3333-333333333333') $$,
  'profile_facets: legacy kind=expert still accepted'
);

-- 4. NEGATIVE: unknown facet_kind still rejected by the CHECK
select throws_ok(
  $$ insert into public.profile_facets (profile_id, facet_kind, created_by)
     values ('e3333333-3333-3333-3333-333333333333', 'mentor',
             'e3333333-3333-3333-3333-333333333333') $$,
  '23514',
  null,
  'profile_facets: unknown facet_kind fails the widened CHECK'
);
reset role;

-- =============================================================================
-- Non-owner: draft invisible; listed visible (status = master switch)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'f3333333-3333-3333-3333-333333333333';

-- 5. NEGATIVE: a draft purpose row is invisible to another member
select is(
  (select count(*)::int from public.profile_facets
   where profile_id = 'e3333333-3333-3333-3333-333333333333'
     and facet_kind = 'purpose'),
  0,
  'profile_facets: non-owner cannot read a draft purpose row'
);

-- 6. NEGATIVE: non-owner UPDATE is a silent no-op (RLS USING filters the row)
select lives_ok(
  $$ update public.profile_facets set status = 'listed'
     where profile_id = 'e3333333-3333-3333-3333-333333333333'
       and facet_kind = 'purpose' $$,
  'profile_facets: non-owner UPDATE on a purpose row does not error'
);
reset role;

-- 7. NEGATIVE: anon cannot read the draft purpose row either
set local role anon;
select is(
  (select count(*)::int from public.profile_facets
   where profile_id = 'e3333333-3333-3333-3333-333333333333'
     and facet_kind = 'purpose'),
  0,
  'profile_facets: anon cannot read a draft purpose row'
);
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to 'e3333333-3333-3333-3333-333333333333';

-- 8. …and the owner confirms the non-owner UPDATE changed nothing
select is(
  (select status from public.profile_facets
   where profile_id = 'e3333333-3333-3333-3333-333333333333'
     and facet_kind = 'purpose'),
  'draft',
  'profile_facets: purpose row still draft after non-owner UPDATE attempt'
);

-- 9. Owner lists the purpose facet (the action derives this from the visibility map)
select lives_ok(
  $$ update public.profile_facets set status = 'listed'
     where profile_id = 'e3333333-3333-3333-3333-333333333333'
       and facet_kind = 'purpose' $$,
  'profile_facets: owner flips purpose row to listed'
);
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to 'f3333333-3333-3333-3333-333333333333';

-- 10. Listed purpose row is readable by another member (row status is the master switch)
select is(
  (select count(*)::int from public.profile_facets
   where profile_id = 'e3333333-3333-3333-3333-333333333333'
     and facet_kind = 'purpose'
     and status = 'listed'),
  1,
  'profile_facets: listed purpose row visible to others'
);
reset role;

select * from finish();
rollback;
