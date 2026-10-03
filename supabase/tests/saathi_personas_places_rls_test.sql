-- pgTAP test: SevaSaathi / SevaOrganization foundation.
-- Run with: supabase test db  (requires Docker)
-- Targets the v2 schema (post-cutover) + 20260525000001_v2_saathi_personas_places.
--
-- Covers:
--   profiles      — auto referral_code; config-driven persona validation;
--                   default_persona must be a selected persona
--   persona_definitions — public read; non-superadmin cannot write
--   profile_places      — owner CRUD; non-owner blocked; public flag; safe view
--   stakeholder_branches — public read; only owner/admin members write
--   affiliate_referrals  — referrer reads own; authenticated cannot insert

begin;

create extension if not exists pgtap with schema extensions;

select plan(16);

-- =============================================================================
-- SEED: auth.users (trigger fills public.profiles + auto referral_code)
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  ('a1111111-1111-1111-1111-111111111111', 'alice-sp@test.local',
   jsonb_build_object('username', 'alice_sp')),
  ('b1111111-1111-1111-1111-111111111111', 'bob-sp@test.local',
   jsonb_build_object('username', 'bob_sp'));

-- =============================================================================
-- profiles: referral_code + persona validation
-- =============================================================================

-- 1. New profile auto-generates a referral_code
select isnt(
  (select referral_code from public.profiles
   where id = 'a1111111-1111-1111-1111-111111111111'),
  null,
  'profiles: referral_code auto-generated on signup'
);

-- 2. Owner can set a valid persona + matching default_persona
set local role authenticated;
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
select lives_ok(
  $$ update public.profiles
     set personas = array['sevapremi','leader']::text[],
         default_persona = 'leader'
     where id = 'a1111111-1111-1111-1111-111111111111' $$,
  'profiles: owner sets valid personas + matching default_persona'
);

-- 3. NEGATIVE: default_persona not among selected personas → 23514
select throws_ok(
  $$ update public.profiles
     set default_persona = 'donor'
     where id = 'a1111111-1111-1111-1111-111111111111' $$,
  '23514',
  null,
  'profiles: default_persona must be one of the selected personas'
);

-- 4. NEGATIVE: unknown persona key → 23514 (config-driven trigger)
select throws_ok(
  $$ update public.profiles
     set personas = array['sevapremi','not_a_persona']::text[]
     where id = 'a1111111-1111-1111-1111-111111111111' $$,
  '23514',
  null,
  'profiles: unknown persona key fails config-driven validation'
);
reset role;

-- =============================================================================
-- persona_definitions
-- =============================================================================

-- 5. public (anon) can read the catalog
set local role anon;
select ok(
  (select count(*) from public.persona_definitions) >= 12,
  'persona_definitions: anon can read the seeded catalog (>=12 rows)'
);
reset role;

-- 6. NEGATIVE: non-superadmin authenticated cannot insert
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.persona_definitions (slug, label, applies_to)
     values ('rogue', 'Rogue', 'individual') $$,
  '42501',
  null,
  'persona_definitions: non-superadmin INSERT is blocked'
);
reset role;

-- =============================================================================
-- profile_places
-- =============================================================================

-- 7. owner can insert own place
set local role authenticated;
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
select lives_ok(
  $$ insert into public.profile_places (id, profile_id, kind, title, lat, lng, is_public)
     values ('aa000000-0000-0000-0000-000000000001',
             'a1111111-1111-1111-1111-111111111111',
             'home', 'My Home', 12.971599, 77.594566, false) $$,
  'profile_places: owner can insert own place'
);

-- 8. owner can insert a PUBLIC place too
select lives_ok(
  $$ insert into public.profile_places (id, profile_id, kind, title, lat, lng, is_public)
     values ('aa000000-0000-0000-0000-000000000002',
             'a1111111-1111-1111-1111-111111111111',
             'work', 'My Office', 12.911234, 77.611111, true) $$,
  'profile_places: owner can insert a public place'
);
reset role;

-- 9. NEGATIVE: user B cannot insert a place for user A
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.profile_places (profile_id, kind, title)
     values ('a1111111-1111-1111-1111-111111111111', 'home', 'Hijack') $$,
  '42501',
  null,
  'profile_places: cannot insert a place for another profile'
);

-- 10. NEGATIVE: user B cannot SELECT A's PRIVATE place
select is(
  (select count(*)::int from public.profile_places
   where id = 'aa000000-0000-0000-0000-000000000001'),
  0,
  'profile_places: non-owner cannot read a private place'
);

-- 11. user B CAN SELECT A's PUBLIC place
select is(
  (select count(*)::int from public.profile_places
   where id = 'aa000000-0000-0000-0000-000000000002'),
  1,
  'profile_places: non-owner can read a public place'
);
reset role;

-- 12. _safe view coarsens coordinates (round to 2 dp) for public places
set local role anon;
select is(
  (select lat from public.profile_places_safe
   where id = 'aa000000-0000-0000-0000-000000000002'),
  12.91::double precision,
  'profile_places_safe: coordinates are coarsened to ~2dp'
);
reset role;

-- =============================================================================
-- stakeholder_branches  (seed a stakeholder + owner membership for alice)
-- =============================================================================
insert into public.stakeholders (id, slug, name, kind)
values ('5a000000-0000-0000-0000-000000000001', 'acme-ngo', 'Acme NGO', 'ngo');

insert into public.stakeholder_members (stakeholder_id, profile_id, role)
values ('5a000000-0000-0000-0000-000000000001',
        'a1111111-1111-1111-1111-111111111111', 'owner');

-- 13. NEGATIVE: non-member cannot insert a branch
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.stakeholder_branches (stakeholder_id, title)
     values ('5a000000-0000-0000-0000-000000000001', 'Rogue Branch') $$,
  '42501',
  null,
  'stakeholder_branches: non-member INSERT is blocked'
);
reset role;

-- 14. owner-member CAN insert a branch
set local role authenticated;
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
select lives_ok(
  $$ insert into public.stakeholder_branches (stakeholder_id, title, is_headquarters)
     values ('5a000000-0000-0000-0000-000000000001', 'HQ', true) $$,
  'stakeholder_branches: owner-member CAN insert a branch'
);
reset role;

-- 15. branches are public directory data (anon can read)
set local role anon;
select is(
  (select count(*)::int from public.stakeholder_branches
   where stakeholder_id = '5a000000-0000-0000-0000-000000000001'),
  1,
  'stakeholder_branches: anon can read branches (public directory)'
);
reset role;

-- =============================================================================
-- affiliate_referrals  (seed a referral for alice via superuser)
-- =============================================================================
insert into public.affiliate_referrals (id, referrer_id, referral_code, status)
values ('af000000-0000-0000-0000-000000000001',
        'a1111111-1111-1111-1111-111111111111',
        (select referral_code from public.profiles
         where id = 'a1111111-1111-1111-1111-111111111111'),
        'clicked');

-- 16. NEGATIVE: authenticated user cannot INSERT (service-role only)
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.affiliate_referrals (referrer_id, referral_code)
     values ('b1111111-1111-1111-1111-111111111111', 'abc123') $$,
  '42501',
  null,
  'affiliate_referrals: authenticated INSERT is blocked (service-role only)'
);
reset role;

select * from finish();
rollback;
