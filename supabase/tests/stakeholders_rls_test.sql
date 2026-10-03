-- pgTAP test: stakeholders + problem_stakeholders RLS, triggers, constraints.
-- Run with: supabase test db  (requires Docker)
--
-- Covers P1.5 tests from .claude/plans/p1.5-stakeholders.md:
--   C1  — jurisdiction_scope='locality' + locality_id=null → check violation
--   C2  — verified=true + verified_by=null → check violation
--   R1a — anon SELECT returns only verified rows
--   R1b — user A cannot SELECT user B's unverified rows
--   R1c — content_admin SELECT returns all rows incl. unverified
--   R2  — anon INSERT on stakeholders is blocked
--   R3  — authed INSERT with verified=false succeeds
--   R4  — authed INSERT with verified=true is blocked (policy)
--   R5  — creator can UPDATE own unverified row
--   R6  — user B cannot UPDATE user A's row
--   R7  — creator cannot flip verified=true (policy with_check rejects)
--   R8  — content_admin can flip verified=true; trigger stamps verified_by/at
--   R9  — no user DELETE policy → even creator cannot DELETE
--   T1  — INSERT into problem_stakeholders with non-problem post raises
--   R11 — anon INSERT on problem_stakeholders is blocked
--   R12 — authed INSERT `notified` on public problem succeeds
--   R12d— authed non-author INSERT on a private problem is blocked (visibility)
--   R13 — authed INSERT `follower` on public problem succeeds
--   R14 — non-author cannot INSERT `owner` on others' problem
--   R15 — post author can INSERT `owner` on own problem
--   R17 — non-author cannot INSERT `owner` on editorial problem
--   R18 — authenticated CAN INSERT `notified` on editorial problem
--   R19a— row creator can UPDATE `notified_at`
--   R19c— UPDATE of `relevance` is blocked by BEFORE UPDATE trigger
--   R22 — user C (neither creator nor author) cannot DELETE link

begin;

create extension if not exists pgtap with schema extensions;

select plan(29);

-- =============================================================================
-- SEED: auth.users (trigger handle_new_user fills public.profiles)
-- editorial uses the deterministic UUID is_editorial() checks for.
-- =============================================================================

insert into auth.users (id, email, raw_user_meta_data) values
  ('a1111111-1111-1111-1111-111111111111', 'alice-sh@test.local',
   jsonb_build_object('username', 'alice_sh')),
  ('b1111111-1111-1111-1111-111111111111', 'bob-sh@test.local',
   jsonb_build_object('username', 'bob_sh')),
  ('c1111111-1111-1111-1111-111111111111', 'carol-sh@test.local',
   jsonb_build_object('username', 'carol_sh')),
  ('f1111111-1111-1111-1111-111111111111', 'cadmin-sh@test.local',
   jsonb_build_object('username', 'cadmin_sh'));

-- editorial@ uses the fixed UUID hard-coded in is_editorial(); create it here
-- only if it does not already exist (production migration 000005 creates it).
insert into auth.users (id, email, raw_user_meta_data)
select 'e0000000-0000-0000-0000-000000000001',
       'editorial-sh@test.local',
       jsonb_build_object('username', 'editorial_sh')
where not exists (select 1 from auth.users where id = 'e0000000-0000-0000-0000-000000000001');

-- Grant content_admin to cadmin (need super_admin first for granted_by FK)
insert into public.moderator_roles
  (user_id, role, scope_locality_id, scope_language, scope_category, granted_by)
values
  ('f1111111-1111-1111-1111-111111111111', 'content_admin', null, null, null,
   'f1111111-1111-1111-1111-111111111111');  -- self-granted for test isolation

-- =============================================================================
-- SEED: posts — alice has a public problem, bob has a private one,
-- an editorial problem exists, and a non-problem post for trigger test.
-- =============================================================================

insert into public.posts
  (id, type, slug, author_id, source_lang, visibility, moderation_status,
   is_editorial, adopted_from_editorial, tags)
values
  -- alice's public visible problem
  ('a2222222-0000-0000-0000-000000000001', 'problem', 'alice-public-problem-sh',
   'a1111111-1111-1111-1111-111111111111', 'en', 'public', 'visible',
   false, false, '{}'),
  -- bob's private problem (visibility='private')
  ('b2222222-0000-0000-0000-000000000001', 'problem', 'bob-private-problem-sh',
   'b1111111-1111-1111-1111-111111111111', 'en', 'private', 'visible',
   false, false, '{}'),
  -- editorial-owned problem
  ('e2222222-0000-0000-0000-000000000001', 'problem', 'editorial-problem-sh',
   'e0000000-0000-0000-0000-000000000001', 'en', 'public', 'visible',
   true, false, '{}'),
  -- a story (non-problem) for trigger test T1
  ('a2222222-0000-0000-0000-000000000002', 'story', 'alice-story-sh',
   'a1111111-1111-1111-1111-111111111111', 'en', 'public', 'visible',
   false, false, '{}');

-- =============================================================================
-- TEST C1: jurisdiction_scope='locality' + locality_id=null → check violation
-- =============================================================================
select throws_ok(
  $$ insert into public.stakeholders
       (slug, name, role, jurisdiction_scope, locality_id, created_by)
     values ('sh-c1', 'Bad Stakeholder', 'ngo', 'locality', null,
             'a1111111-1111-1111-1111-111111111111') $$,
  '23514',
  null,
  'C1: jurisdiction_scope=locality without locality_id violates check constraint'
);

-- =============================================================================
-- TEST C2: verified=true + verified_by=null → check violation
-- Bypasses RLS (superuser) to hit the CHECK directly.
-- =============================================================================
select throws_ok(
  $$ insert into public.stakeholders
       (slug, name, role, jurisdiction_scope, created_by,
        verified, verified_by, verified_at)
     values ('sh-c2', 'Bad Verified', 'ngo', 'national',
             'a1111111-1111-1111-1111-111111111111',
             true, null, null) $$,
  '23514',
  null,
  'C2: verified=true without verified_by violates check constraint'
);

-- =============================================================================
-- SEED: a verified stakeholder (owned by alice) and an unverified one
-- (owned by alice). Direct superuser inserts bypass RLS policies.
-- =============================================================================

insert into public.stakeholders
  (id, slug, name, role, jurisdiction_scope, created_by,
   verified, verified_by, verified_at)
values
  -- verified, public-visible
  ('a3333333-0000-0000-0000-000000000001', 'sh-verified-ngo', 'Verified NGO', 'ngo',
   'national',
   'a1111111-1111-1111-1111-111111111111',
   true,
   'f1111111-1111-1111-1111-111111111111',
   now()),
  -- alice's unverified — should be hidden from bob
  ('a3333333-0000-0000-0000-000000000002', 'sh-alice-unverified', 'Alice Unverified', 'ngo',
   'national',
   'a1111111-1111-1111-1111-111111111111',
   false, null, null);

-- =============================================================================
-- TEST R1a: anon SELECT returns only verified rows
-- =============================================================================
set local role anon;
select is(
  (select count(*)::int from public.stakeholders
   where id in ('a3333333-0000-0000-0000-000000000001',
                'a3333333-0000-0000-0000-000000000002')),
  1,
  'R1a: anon sees only the 1 verified stakeholder, not the unverified one'
);
reset role;

-- =============================================================================
-- TEST R1b: bob (not creator) cannot see alice's unverified stakeholder
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
select is(
  (select count(*)::int from public.stakeholders
   where id = 'a3333333-0000-0000-0000-000000000002'),
  0,
  'R1b: bob cannot SELECT alice''s unverified stakeholder'
);

-- alice (creator) CAN see her own unverified stakeholder
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
select is(
  (select count(*)::int from public.stakeholders
   where id = 'a3333333-0000-0000-0000-000000000002'),
  1,
  'R1b companion: alice CAN SELECT her own unverified stakeholder'
);
reset role;

-- =============================================================================
-- TEST R1c: content_admin sees all stakeholders
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'f1111111-1111-1111-1111-111111111111';
select is(
  (select count(*)::int from public.stakeholders
   where id in ('a3333333-0000-0000-0000-000000000001',
                'a3333333-0000-0000-0000-000000000002')),
  2,
  'R1c: content_admin sees both verified and unverified stakeholders'
);
reset role;

-- =============================================================================
-- TEST R2: anon INSERT on stakeholders is blocked
-- =============================================================================
set local role anon;
select throws_ok(
  $$ insert into public.stakeholders
       (slug, name, role, jurisdiction_scope, created_by)
     values ('sh-anon', 'Anon NGO', 'ngo', 'national',
             'a1111111-1111-1111-1111-111111111111') $$,
  '42501',
  null,
  'R2: anon INSERT on stakeholders is BLOCKED'
);
reset role;

-- =============================================================================
-- TEST R3: authed INSERT with verified=false succeeds
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
select lives_ok(
  $$ insert into public.stakeholders
       (slug, name, role, jurisdiction_scope, created_by)
     values ('sh-r3', 'R3 NGO', 'ngo', 'national',
             'a1111111-1111-1111-1111-111111111111') $$,
  'R3: authed INSERT with verified=false (default) succeeds'
);
reset role;

-- =============================================================================
-- TEST R4: authed INSERT with verified=true is blocked by policy
-- (WITH CHECK requires verified=false)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.stakeholders
       (slug, name, role, jurisdiction_scope, created_by,
        verified, verified_by, verified_at)
     values ('sh-r4', 'Self-Verified', 'ngo', 'national',
             'a1111111-1111-1111-1111-111111111111',
             true,
             'a1111111-1111-1111-1111-111111111111',
             now()) $$,
  '42501',
  null,
  'R4: authed user cannot INSERT with verified=true (policy rejects)'
);
reset role;

-- =============================================================================
-- TEST R5: alice can UPDATE her own unverified stakeholder
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
with attempted as (
  update public.stakeholders
  set    description = 'alice update ok'
  where  id = 'a3333333-0000-0000-0000-000000000002'
  returning 1
)
select is(
  (select count(*)::int from attempted),
  1,
  'R5: creator can UPDATE own unverified stakeholder'
);
reset role;

-- =============================================================================
-- TEST R6: bob cannot UPDATE alice's stakeholder (0 rows)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
with attempted as (
  update public.stakeholders
  set    description = 'bob should not change this'
  where  id = 'a3333333-0000-0000-0000-000000000002'
  returning 1
)
select is(
  (select count(*)::int from attempted),
  0,
  'R6: non-creator CANNOT update someone else''s stakeholder'
);
reset role;

-- =============================================================================
-- TEST R7: alice cannot flip verified=true on her own row
-- (update_own policy WITH CHECK requires verified=false)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ update public.stakeholders
     set    verified = true,
            verified_by = 'a1111111-1111-1111-1111-111111111111',
            verified_at = now()
     where  id = 'a3333333-0000-0000-0000-000000000002' $$,
  '42501',
  null,
  'R7: creator CANNOT flip verified=true on own row (policy rejects)'
);
reset role;

-- =============================================================================
-- TEST R8: content_admin flips verified=true; trigger stamps verified_by/at
-- content_admin sets verified=true without explicitly providing verified_by —
-- the stakeholders_stamp_verification trigger fills it from auth.uid().
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'f1111111-1111-1111-1111-111111111111';
update public.stakeholders
set    verified = true
where  id = 'a3333333-0000-0000-0000-000000000002';

select is(
  (select verified_by from public.stakeholders
   where  id = 'a3333333-0000-0000-0000-000000000002'),
  'f1111111-1111-1111-1111-111111111111'::uuid,
  'R8: content_admin UPDATE verified=true; trigger stamps verified_by with auth.uid()'
);
reset role;

-- =============================================================================
-- TEST R9: creator cannot DELETE (no user DELETE policy)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ delete from public.stakeholders
     where id = 'a3333333-0000-0000-0000-000000000001' $$,
  '42501',
  null,
  'R9: creator CANNOT DELETE stakeholder (no user DELETE policy)'
);
reset role;

-- =============================================================================
-- TEST T1: INSERT into problem_stakeholders with non-problem post raises
-- Trigger problem_stakeholders_enforce_post_type rejects type='story'.
-- =============================================================================
select throws_ok(
  $$ insert into public.problem_stakeholders
       (post_id, stakeholder_id, relevance, added_by)
     values (
       'a2222222-0000-0000-0000-000000000002',  -- alice's story (non-problem)
       'a3333333-0000-0000-0000-000000000001',  -- verified stakeholder
       'notified',
       'a1111111-1111-1111-1111-111111111111'
     ) $$,
  'P0001',
  null,
  'T1: INSERT problem_stakeholders for non-problem post raises exception'
);

-- =============================================================================
-- TEST R11: anon INSERT on problem_stakeholders is blocked
-- =============================================================================
set local role anon;
select throws_ok(
  $$ insert into public.problem_stakeholders
       (post_id, stakeholder_id, relevance, added_by)
     values (
       'a2222222-0000-0000-0000-000000000001',
       'a3333333-0000-0000-0000-000000000001',
       'notified',
       'a1111111-1111-1111-1111-111111111111'
     ) $$,
  '42501',
  null,
  'R11: anon INSERT on problem_stakeholders is BLOCKED'
);
reset role;

-- =============================================================================
-- TEST R12: authed INSERT `notified` on public problem succeeds
-- Bob (non-author) links the verified stakeholder as `notified` on alice's
-- public problem.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
select lives_ok(
  $$ insert into public.problem_stakeholders
       (post_id, stakeholder_id, relevance, added_by)
     values (
       'a2222222-0000-0000-0000-000000000001',
       'a3333333-0000-0000-0000-000000000001',
       'notified',
       'b1111111-1111-1111-1111-111111111111'
     ) $$,
  'R12: authed non-author CAN INSERT `notified` on public problem'
);
reset role;

-- =============================================================================
-- TEST R12d: authed non-author INSERT on a private problem is blocked
-- Bob's problem is private. Carol is not the author. WITH CHECK visibility
-- gate rejects.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'c1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.problem_stakeholders
       (post_id, stakeholder_id, relevance, added_by)
     values (
       'b2222222-0000-0000-0000-000000000001',  -- bob's PRIVATE problem
       'a3333333-0000-0000-0000-000000000001',
       'notified',
       'c1111111-1111-1111-1111-111111111111'
     ) $$,
  '42501',
  null,
  'R12d: non-author CANNOT INSERT on a private problem (visibility check)'
);
reset role;

-- =============================================================================
-- TEST R13: authed INSERT `follower` on public problem succeeds
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'c1111111-1111-1111-1111-111111111111';
select lives_ok(
  $$ insert into public.problem_stakeholders
       (post_id, stakeholder_id, relevance, added_by)
     values (
       'a2222222-0000-0000-0000-000000000001',
       'a3333333-0000-0000-0000-000000000001',
       'follower',
       'c1111111-1111-1111-1111-111111111111'
     ) $$,
  'R13: authed user CAN INSERT `follower` on public problem'
);
reset role;

-- =============================================================================
-- TEST R14: non-author cannot INSERT `owner` on others' problem
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.problem_stakeholders
       (post_id, stakeholder_id, relevance, added_by)
     values (
       'a2222222-0000-0000-0000-000000000001',  -- alice's problem
       'a3333333-0000-0000-0000-000000000001',
       'owner',                                   -- owner requires author
       'b1111111-1111-1111-1111-111111111111'
     ) $$,
  '42501',
  null,
  'R14: non-author CANNOT INSERT `owner` on someone else''s problem'
);
reset role;

-- =============================================================================
-- TEST R15: post author CAN INSERT `owner` on own problem
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
select lives_ok(
  $$ insert into public.problem_stakeholders
       (post_id, stakeholder_id, relevance, added_by)
     values (
       'a2222222-0000-0000-0000-000000000001',
       'a3333333-0000-0000-0000-000000000001',
       'owner',
       'a1111111-1111-1111-1111-111111111111'
     ) $$,
  'R15: post author CAN INSERT `owner` on own problem'
);
reset role;

-- =============================================================================
-- TEST R17: non-author cannot INSERT `owner` on editorial problem
-- carol (not editorial, not content_admin) tries owner on editorial post.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'c1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.problem_stakeholders
       (post_id, stakeholder_id, relevance, added_by)
     values (
       'e2222222-0000-0000-0000-000000000001',  -- editorial problem
       'a3333333-0000-0000-0000-000000000001',
       'owner',
       'c1111111-1111-1111-1111-111111111111'
     ) $$,
  '42501',
  null,
  'R17: non-author community user CANNOT INSERT `owner` on editorial problem'
);
reset role;

-- =============================================================================
-- TEST R18: authenticated CAN INSERT `notified` on editorial problem
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'c1111111-1111-1111-1111-111111111111';
select lives_ok(
  $$ insert into public.problem_stakeholders
       (post_id, stakeholder_id, relevance, added_by)
     values (
       'e2222222-0000-0000-0000-000000000001',
       'a3333333-0000-0000-0000-000000000001',
       'notified',
       'c1111111-1111-1111-1111-111111111111'
     ) $$,
  'R18: community user CAN INSERT `notified` on editorial problem'
);
reset role;

-- =============================================================================
-- TEST R19a: row creator can UPDATE notified_at
-- Bob is the added_by of the R12 `notified` row. He stamps notified_at.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
with attempted as (
  update public.problem_stakeholders
  set    notified_at = now()
  where  post_id        = 'a2222222-0000-0000-0000-000000000001'
    and  stakeholder_id = 'a3333333-0000-0000-0000-000000000001'
    and  relevance      = 'notified'
  returning 1
)
select is(
  (select count(*)::int from attempted),
  1,
  'R19a: row creator CAN UPDATE notified_at'
);
reset role;

-- =============================================================================
-- TEST R19b: user C (neither creator nor author) cannot UPDATE notified_at
-- Carol is not added_by (bob is) and not the post author (alice is).
-- RLS USING clause filters out the row → 0 rows affected.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'c1111111-1111-1111-1111-111111111111';
with attempted as (
  update public.problem_stakeholders
  set    notified_at = now()
  where  post_id        = 'a2222222-0000-0000-0000-000000000001'
    and  stakeholder_id = 'a3333333-0000-0000-0000-000000000001'
    and  relevance      = 'notified'
  returning 1
)
select is(
  (select count(*)::int from attempted),
  0,
  'R19b: user C (neither creator nor author) CANNOT UPDATE notified_at (0 rows)'
);
reset role;

-- =============================================================================
-- TEST R19c: UPDATE of `relevance` blocked by lock-columns trigger
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ update public.problem_stakeholders
     set    relevance = 'follower'
     where  post_id        = 'a2222222-0000-0000-0000-000000000001'
       and  stakeholder_id = 'a3333333-0000-0000-0000-000000000001'
       and  relevance      = 'notified'
       and  added_by       = 'b1111111-1111-1111-1111-111111111111' $$,
  'P0001',
  null,
  'R19c: UPDATE of `relevance` is rejected by lock-columns trigger'
);
reset role;

-- =============================================================================
-- TEST R22: user C (neither creator nor author) cannot DELETE link
-- Carol is not added_by on the R12 row (bob is) and not the post author
-- (alice is). DELETE returns 0 rows.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'c1111111-1111-1111-1111-111111111111';
with attempted as (
  delete from public.problem_stakeholders
  where  post_id        = 'a2222222-0000-0000-0000-000000000001'
    and  stakeholder_id = 'a3333333-0000-0000-0000-000000000001'
    and  relevance      = 'notified'
  returning 1
)
select is(
  (select count(*)::int from attempted),
  0,
  'R22: user C (not creator, not author) CANNOT DELETE a link (0 rows)'
);
reset role;

-- =============================================================================
-- TEST R20: row creator can DELETE own link
-- Bob added (alice-problem, verified-ngo, notified) in R12. Bob should be
-- able to delete it — the notified_at was stamped in R19a; row still exists.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b1111111-1111-1111-1111-111111111111';
with deleted as (
  delete from public.problem_stakeholders
  where  post_id        = 'a2222222-0000-0000-0000-000000000001'
    and  stakeholder_id = 'a3333333-0000-0000-0000-000000000001'
    and  relevance      = 'notified'
  returning 1
)
select is(
  (select count(*)::int from deleted),
  1,
  'R20: row creator (bob) CAN DELETE their own link'
);
reset role;

-- =============================================================================
-- TEST R21: post author can DELETE any link on own problem
-- Alice is the author of alice-problem. She deletes carol's follower row
-- even though she is not the added_by.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a1111111-1111-1111-1111-111111111111';
with deleted as (
  delete from public.problem_stakeholders
  where  post_id        = 'a2222222-0000-0000-0000-000000000001'
    and  stakeholder_id = 'a3333333-0000-0000-0000-000000000001'
    and  relevance      = 'follower'
  returning 1
)
select is(
  (select count(*)::int from deleted),
  1,
  'R21: post author (alice) CAN DELETE any link on own problem'
);
reset role;

-- =============================================================================
-- Finish
-- =============================================================================
select * from finish();
rollback;
