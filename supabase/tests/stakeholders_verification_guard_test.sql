-- pgTAP test: P4.13 stakeholder verification guard.
-- Run with: supabase test db supabase/tests/stakeholders_verification_guard_test.sql
-- Runs in CI via .github/workflows/db-tests.yml
--
-- Covers guard_stakeholder_verification() from
-- 20260717000001_p4_13_stakeholder_verification_guard.sql.
--
-- v2-shaped and self-contained. The older stakeholders_rls_test.sql covers the
-- same ground (its R7/R8) but is written against the v1 table — `role`,
-- `jurisdiction_scope`, `problem_stakeholders`, `moderator_roles` — so it dies
-- at its first INSERT and has not run since the 23 May 2026 cutover. Do not
-- extend that file; it is quarantined pending the v2 drift repair.
--
-- UPDATE door — guard_stakeholder_verification() trigger:
--   N1 — member creator CANNOT flip verified=true                    (the hole)
--   N2 — member creator CANNOT write verified_by / verified_at directly
--   N3 — member creator CANNOT unverify their own verified row
--   P1 — content_admin CAN verify; trigger stamps verified_by = their uid
--   P2 — member creator CAN still edit description (guard is not over-broad)
--   P3 — unverify clears verified_by / verified_at
--   P4 — moderator CAN verify (can_moderate(), per plan Decision 1)
--   S1 — service_role (no JWT) bypasses the guard — the seed carve-out
--
-- INSERT door — stakeholders_insert WITH CHECK:
--   N4 — member CANNOT insert a row with verified=true      (live prod hole)
--   N5 — member CANNOT insert verified_by / verified_at
--   P5 — member CAN still insert an ordinary unverified row
--
-- N4 is the one that mattered: a signed-in member could POST to PostgREST with
-- {"verified": true} and publish a fake verified stakeholder to anon readers,
-- no app code involved. The trigger does NOT cover it — BEFORE UPDATE never
-- fires on INSERT — so it is the policy that has to hold, and this test is what
-- proves the policy holds.

begin;

create extension if not exists pgtap with schema extensions;

select plan(11);

-- =============================================================================
-- SEED
-- auth.users → handle_new_user trigger fills public.profiles.
-- platform_roles.user_id / granted_by have no FK, but insert users first so the
-- rows are realistic (see reference: seeding profiles needs auth.users).
-- =============================================================================

insert into auth.users (id, email, raw_user_meta_data) values
  ('a4444444-0000-0000-0000-000000000001', 'mallory-p413@test.local',
   jsonb_build_object('username', 'mallory_p413')),
  ('b4444444-0000-0000-0000-000000000001', 'cadmin-p413@test.local',
   jsonb_build_object('username', 'cadmin_p413')),
  ('c4444444-0000-0000-0000-000000000001', 'mod-p413@test.local',
   jsonb_build_object('username', 'mod_p413'));

insert into public.platform_roles (user_id, role, granted_by) values
  ('b4444444-0000-0000-0000-000000000001', 'content_admin',
   'b4444444-0000-0000-0000-000000000001'),
  ('c4444444-0000-0000-0000-000000000001', 'moderator',
   'b4444444-0000-0000-0000-000000000001');

-- Rows owned by the member. Superuser INSERT bypasses RLS; a BEFORE UPDATE
-- trigger never fires on INSERT, so these land regardless of the guard.
-- ...0004 is never verified by any assertion below — P2 needs a row that is
-- still unverified at the point it runs.
insert into public.stakeholders (id, slug, name, kind, created_by, verified) values
  ('d4444444-0000-0000-0000-000000000001', 'sh-p413-unverified',
   'Mallory Unverified Org', 'ngo', 'a4444444-0000-0000-0000-000000000001', false),
  ('d4444444-0000-0000-0000-000000000002', 'sh-p413-mod-target',
   'Moderator Target Org', 'ngo', 'a4444444-0000-0000-0000-000000000001', false),
  ('d4444444-0000-0000-0000-000000000004', 'sh-p413-edit-target',
   'Mallory Edit Target Org', 'ngo', 'a4444444-0000-0000-0000-000000000001', false);

insert into public.stakeholders
  (id, slug, name, kind, created_by, verified, verified_by, verified_at)
values
  ('d4444444-0000-0000-0000-000000000003', 'sh-p413-verified',
   'Mallory Verified Org', 'ngo', 'a4444444-0000-0000-0000-000000000001',
   true, 'b4444444-0000-0000-0000-000000000001', now());

-- =============================================================================
-- N1: the hole — creator cannot self-verify.
-- Pre-fix this UPDATE succeeds: stakeholders_update USING passes on
-- created_by = auth.uid(), and the defaulted WITH CHECK passes too.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a4444444-0000-0000-0000-000000000001';
-- Asserts the message, not just SQLSTATE. A missing UPDATE grant also raises
-- 42501, so matching the code alone would still pass if the grant on
-- stakeholders ever disappeared — i.e. it would pass for the wrong reason.
select throws_ok(
  $$ update public.stakeholders
     set    verified = true
     where  id = 'd4444444-0000-0000-0000-000000000001' $$,
  '42501',
  'Only editorial may change stakeholder verification',
  'N1: member creator CANNOT flip verified=true on their own row'
);
reset role;

-- =============================================================================
-- N2: creator cannot forge provenance without touching `verified`.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a4444444-0000-0000-0000-000000000001';
select throws_ok(
  $$ update public.stakeholders
     set    verified_by = 'a4444444-0000-0000-0000-000000000001',
            verified_at = now()
     where  id = 'd4444444-0000-0000-0000-000000000001' $$,
  '42501',
  'Only editorial may change stakeholder verification',
  'N2: member creator CANNOT write verified_by / verified_at directly'
);
reset role;

-- =============================================================================
-- N3: the guard is symmetric — unverify is privileged too.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a4444444-0000-0000-0000-000000000001';
select throws_ok(
  $$ update public.stakeholders
     set    verified = false
     where  id = 'd4444444-0000-0000-0000-000000000003' $$,
  '42501',
  'Only editorial may change stakeholder verification',
  'N3: member creator CANNOT unverify their own verified row'
);
reset role;

-- =============================================================================
-- P1: content_admin verifies; trigger stamps verified_by from auth.uid().
-- Regression guard for the trigger the v2 cutover dropped — verified_by has
-- been NULL on every verification since 23 May 2026.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b4444444-0000-0000-0000-000000000001';
update public.stakeholders
set    verified = true
where  id = 'd4444444-0000-0000-0000-000000000001';
reset role;

select is(
  (select verified_by from public.stakeholders
   where  id = 'd4444444-0000-0000-0000-000000000001'),
  'b4444444-0000-0000-0000-000000000001'::uuid,
  'P1: content_admin verify stamps verified_by with their own uid'
);

-- =============================================================================
-- P2: the guard is not over-broad — ordinary edits still work.
--
-- Deliberately runs against an UNVERIFIED row (...0004). v1's
-- stakeholders_update_own carried `verified = false` in USING, which also froze
-- a row against creator edits once verified; v2 dropped that clause and this
-- trigger does not restore it (it only covers verified/_by/_at). So a creator
-- CAN currently rename a verified row — trust laundering, tracked as a separate
-- follow-up. Asserting P2 on a verified row would quietly ratify that gap as
-- intended behaviour, so it does not.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a4444444-0000-0000-0000-000000000001';
with attempted as (
  update public.stakeholders
  set    description = 'mallory edits her own description'
  where  id = 'd4444444-0000-0000-0000-000000000004'
  returning 1
)
select is(
  (select count(*)::int from attempted),
  1,
  'P2: member creator CAN still edit description on their own unverified row'
);
reset role;

-- =============================================================================
-- P3: unverify clears provenance.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b4444444-0000-0000-0000-000000000001';
update public.stakeholders
set    verified = false
where  id = 'd4444444-0000-0000-0000-000000000003';
reset role;

select ok(
  (select verified_by is null and verified_at is null
   from   public.stakeholders
   where  id = 'd4444444-0000-0000-0000-000000000003'),
  'P3: unverify clears verified_by and verified_at'
);

-- =============================================================================
-- P4: can_moderate() includes moderator (plan Decision 1). Pins the authz
-- scope so a later narrowing to content_admin is a deliberate, visible change.
--
-- Asserts the stamped verified_by rather than lives_ok. The row is created_by
-- mallory, so if moderator were dropped from can_moderate(), stakeholders_update
-- USING would filter the row out: the UPDATE would touch zero rows and raise
-- nothing, and lives_ok would still pass — green while asserting the opposite
-- of what it claims. Checking the write landed is the only non-vacuous form.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'c4444444-0000-0000-0000-000000000001';
update public.stakeholders
set    verified = true
where  id = 'd4444444-0000-0000-0000-000000000002';
reset role;

select is(
  (select verified_by from public.stakeholders
   where  id = 'd4444444-0000-0000-0000-000000000002'),
  'c4444444-0000-0000-0000-000000000001'::uuid,
  'P4: moderator CAN verify (can_moderate covers moderator) and is stamped'
);

-- =============================================================================
-- S1: the service_role carve-out. No JWT → auth.uid() is null → guard returns
-- early. This is what keeps the editorial-stakeholders seed's
-- `on conflict (slug) do update set ... verified = true` from throwing.
--
-- The empty claim is load-bearing: `reset role` above resets the ROLE but NOT
-- the request.jwt.claim.sub GUC, which is still the moderator's uid from P4.
-- Without clearing it auth.uid() stays non-null, the carve-out never runs, and
-- this passes via can_moderate() instead — i.e. green for the wrong reason.
-- =============================================================================
set local role service_role;
set local "request.jwt.claim.sub" to '';
select lives_ok(
  $$ update public.stakeholders
     set    verified = true,
            verified_by = 'b4444444-0000-0000-0000-000000000001',
            verified_at = now()
     where  id = 'd4444444-0000-0000-0000-000000000003' $$,
  'S1: service_role (no auth.uid()) bypasses the guard — seeds keep working'
);
reset role;

-- =============================================================================
-- N4: THE LIVE HOLE. A signed-in member self-publishing a verified stakeholder
-- straight through PostgREST, no app code in the path:
--
--   POST /rest/v1/stakeholders
--   apikey: <NEXT_PUBLIC_SUPABASE_ANON_KEY>   Authorization: Bearer <own JWT>
--   {"slug":"...","name":"Fake Ministry","kind":"govt_body","verified":true}
--
-- Pre-fix the v2 stakeholders_insert WITH CHECK (c7:91) constrained only
-- auth.uid() and created_by, v2_grants:52 grants INSERT to authenticated, and
-- stakeholders_select (c7:84) serves any verified=true row to anon — so the
-- forged row went straight to /solvers. The trigger cannot catch this: BEFORE
-- UPDATE does not fire on INSERT. Only the policy stands here.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a4444444-0000-0000-0000-000000000001';
-- Matches SQLSTATE only, unlike N1-N3. Those assert the trigger's own message
-- to tell a trigger-raise apart from a missing-grant 42501; here the message
-- would be Postgres's own RLS wording, which is not ours to depend on. P5 below
-- is what keeps N4/N5 honest instead: if the INSERT grant vanished, or the
-- policy were tightened to `false`, these two would still pass on a 42501 —
-- but P5 would fail. The pair is non-vacuous; neither half is alone.
select throws_ok(
  $$ insert into public.stakeholders (slug, name, kind, created_by, verified)
     values ('sh-p413-forged', 'Fake Ministry of Health', 'govt_body',
             'a4444444-0000-0000-0000-000000000001', true) $$,
  '42501',
  null,
  'N4: member CANNOT insert a row with verified=true'
);
reset role;

-- =============================================================================
-- N5: the same door with created_by omitted (the orphan variant — it passed the
-- old `created_by is null` branch) and provenance forged directly.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a4444444-0000-0000-0000-000000000001';
select throws_ok(
  $$ insert into public.stakeholders
       (slug, name, kind, verified, verified_by, verified_at)
     values ('sh-p413-forged-2', 'Fake Ministry of Finance', 'govt_body',
             true, 'b4444444-0000-0000-0000-000000000001', now()) $$,
  '42501',
  null,
  'N5: member CANNOT insert forged verified_by / verified_at'
);
reset role;

-- =============================================================================
-- P5: the policy is not over-broad — ordinary submissions still work.
-- Without this, tightening stakeholders_insert to `false` would pass N4/N5.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a4444444-0000-0000-0000-000000000001';
select lives_ok(
  $$ insert into public.stakeholders (slug, name, kind, created_by)
     values ('sh-p413-honest', 'Honest Community Trust', 'ngo',
             'a4444444-0000-0000-0000-000000000001') $$,
  'P5: member CAN still submit an ordinary unverified stakeholder'
);
reset role;

select * from finish();
rollback;
