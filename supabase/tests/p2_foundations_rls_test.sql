-- pgTAP test: P2.0 foundations — RLS + trigger / constraint behaviour for
--             reactions overhaul, idea, inspiration, post_verifications,
--             locality_digest_subscribers, crisis_events, ai_suggestions,
--             editorial_inbox, story_to_vastra_clickthroughs.
--
-- Run with: supabase test db
--
-- Numbering keeps the existing P1 file (posts_rls_test.sql) untouched.

begin;

create extension if not exists pgtap with schema extensions;

select plan(20);

-- =============================================================================
-- SEED users
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'p2_alice@test.local',
   jsonb_build_object('username', 'p2_alice')),
  ('22222222-2222-2222-2222-222222222222', 'p2_bob@test.local',
   jsonb_build_object('username', 'p2_bob')),
  -- editorial service-account UUID is hardcoded in is_editorial()
  ('e0000000-0000-0000-0000-000000000001', 'editorial@sevapremi.in',
   jsonb_build_object('username', 'editorial')),
  -- super_admin
  ('e1111111-1111-1111-1111-111111111111', 'p2_super@test.local',
   jsonb_build_object('username', 'p2_super'));

insert into public.moderator_roles
  (user_id, role, scope_locality_id, scope_language, scope_category, granted_by)
values
  ('e1111111-1111-1111-1111-111111111111', 'super_admin', null, null, null,
   'e1111111-1111-1111-1111-111111111111');

-- =============================================================================
-- SEED posts (problem + idea + inspiration; bypassing RLS as superuser)
-- =============================================================================
insert into public.posts
  (id, type, slug, author_id, locality_id, source_lang, visibility, moderation_status, tags)
values
  -- alice's public problem
  ('a1111111-1111-1111-1111-111111111111', 'problem', 'p2-alice-problem',
   '11111111-1111-1111-1111-111111111111',
   '10000000-0000-0000-0000-000000000001', 'en', 'public', 'visible', '{}'),
  -- alice's idea (child of her own problem)
  ('a1111111-1111-1111-1111-111111111112', 'idea', 'p2-alice-idea',
   '11111111-1111-1111-1111-111111111111',
   null, 'en', 'public', 'visible', '{}'),
  -- bob's inspiration (in_review)
  ('b2222222-2222-2222-2222-222222222221', 'inspiration', 'p2-bob-inspiration',
   '22222222-2222-2222-2222-222222222222',
   null, 'en', 'public', 'visible', '{}');

insert into public.problem_details (post_id, category, severity, status)
values ('a1111111-1111-1111-1111-111111111111', 'water', 3, 'reported');

-- =============================================================================
-- TEST 1: post_reactions kind='down' is REJECTED (CHECK constraint)
-- =============================================================================
select throws_ok(
  $$ insert into public.post_reactions (post_id, user_id, kind)
     values ('a1111111-1111-1111-1111-111111111111',
             '11111111-1111-1111-1111-111111111111', 'down') $$,
  '23514',
  null,
  'TEST 1 NEGATIVE: post_reactions.kind=down is rejected by CHECK'
);

-- =============================================================================
-- TEST 2: post_reactions kind='up' is REJECTED (CHECK constraint)
-- =============================================================================
select throws_ok(
  $$ insert into public.post_reactions (post_id, user_id, kind)
     values ('a1111111-1111-1111-1111-111111111111',
             '11111111-1111-1111-1111-111111111111', 'up') $$,
  '23514',
  null,
  'TEST 2 NEGATIVE: post_reactions.kind=up is rejected by CHECK'
);

-- =============================================================================
-- TEST 3: kind='verify' insert increments posts.verify_count via trigger
-- =============================================================================
insert into public.post_reactions (post_id, user_id, kind)
values ('a1111111-1111-1111-1111-111111111111',
        '11111111-1111-1111-1111-111111111111', 'verify');

select is(
  (select verify_count from public.posts
   where id = 'a1111111-1111-1111-1111-111111111111'),
  1,
  'TEST 3 POSITIVE: kind=verify increments posts.verify_count to 1'
);

-- =============================================================================
-- TEST 4: kind='share' does NOT increment share_count
--         (share_count is owned by post_share_events trigger)
-- =============================================================================
insert into public.post_reactions (post_id, user_id, kind)
values ('a1111111-1111-1111-1111-111111111111',
        '11111111-1111-1111-1111-111111111111', 'share');

select is(
  (select share_count from public.posts
   where id = 'a1111111-1111-1111-1111-111111111111'),
  0,
  'TEST 4 POSITIVE: kind=share is bookkeeping only; share_count untouched'
);

-- =============================================================================
-- TEST 5: idea_details with non-problem parent → trigger raises
-- =============================================================================
select throws_ok(
  $$ insert into public.idea_details (post_id, parent_problem_id, summary_md)
     values (
       'a1111111-1111-1111-1111-111111111112',  -- alice's idea post
       'b2222222-2222-2222-2222-222222222221',  -- bob's inspiration post (NOT a problem)
       'A reasonable summary of this idea body.'
     ) $$,
  'P0001',
  null,
  'TEST 5 NEGATIVE: idea_details.parent_problem_id pointing at non-problem raises'
);

-- =============================================================================
-- TEST 6: idea_details well-formed → succeeds
-- =============================================================================
select lives_ok(
  $$ insert into public.idea_details (post_id, parent_problem_id, summary_md)
     values (
       'a1111111-1111-1111-1111-111111111112',
       'a1111111-1111-1111-1111-111111111111',
       'Suggest installing a community johad to capture monsoon runoff.'
     ) $$,
  'TEST 6 POSITIVE: idea_details with type=problem parent inserts cleanly'
);

-- =============================================================================
-- TEST 7: inspiration_details with non-inspiration post → trigger raises
-- =============================================================================
select throws_ok(
  $$ insert into public.inspiration_details
       (post_id, source_url, source_platform)
     values (
       'a1111111-1111-1111-1111-111111111111',  -- a problem post, not inspiration
       'https://example.org/some-inspiration',
       'news'
     ) $$,
  'P0001',
  null,
  'TEST 7 NEGATIVE: inspiration_details on non-inspiration post raises'
);

-- =============================================================================
-- TEST 8: inspiration_details public read filter — anon sees verified only
--         (Insert one in_review row + one verified row, then count under anon.)
-- =============================================================================
insert into public.inspiration_details
  (post_id, source_url, source_platform, verification_status)
values
  ('b2222222-2222-2222-2222-222222222221', 'https://example.org/insp-1', 'youtube', 'in_review');

-- a verified inspiration (need a second posts row)
insert into public.posts
  (id, type, slug, author_id, source_lang, visibility, moderation_status, tags)
values
  ('b2222222-2222-2222-2222-222222222222', 'inspiration', 'p2-bob-insp-verified',
   '22222222-2222-2222-2222-222222222222', 'en', 'public', 'visible', '{}');

insert into public.inspiration_details
  (post_id, source_url, source_platform, verification_status, verified_at)
values
  ('b2222222-2222-2222-2222-222222222222', 'https://example.org/insp-2', 'news', 'verified', now());

set local role anon;
select is(
  (select count(*)::int from public.inspiration_details),
  1,
  'TEST 8 POSITIVE: anon sees only verified inspirations (1 of 2 rows)'
);
reset role;

-- =============================================================================
-- TEST 9: post_verifications anonymous insert → denied
-- =============================================================================
set local role anon;
select throws_ok(
  $$ insert into public.post_verifications (post_id, user_id, note)
     values (
       'a1111111-1111-1111-1111-111111111111',
       '11111111-1111-1111-1111-111111111111',
       'I confirm this exists.'
     ) $$,
  '42501',
  null,
  'TEST 9 NEGATIVE: anon CANNOT insert into post_verifications'
);
reset role;

-- =============================================================================
-- TEST 10: post_verifications duplicate (post_id, user_id) → unique violation
-- =============================================================================
insert into public.post_verifications (post_id, user_id, note)
values
  ('a1111111-1111-1111-1111-111111111111',
   '11111111-1111-1111-1111-111111111111',
   'First verify, no photo.');

select throws_ok(
  $$ insert into public.post_verifications (post_id, user_id, note)
     values (
       'a1111111-1111-1111-1111-111111111111',
       '11111111-1111-1111-1111-111111111111',
       'Second verify attempt'
     ) $$,
  '23505',
  null,
  'TEST 10 NEGATIVE: duplicate post_verifications (post_id,user_id) raises unique'
);

-- =============================================================================
-- TEST 11: locality_digest_subscribers — anon SELECT denied
-- =============================================================================
insert into public.locality_digest_subscribers (email, locality_id, locale, user_id)
values
  ('p2_alice@test.local', '10000000-0000-0000-0000-000000000001', 'en',
   '11111111-1111-1111-1111-111111111111');

set local role anon;
select is(
  (select count(*)::int from public.locality_digest_subscribers),
  0,
  'TEST 11 NEGATIVE: anon sees 0 rows of locality_digest_subscribers'
);
reset role;

-- =============================================================================
-- TEST 12: locality_digest_subscribers — bob CANNOT see alice's row
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to '22222222-2222-2222-2222-222222222222';
select is(
  (select count(*)::int from public.locality_digest_subscribers
   where email = 'p2_alice@test.local'),
  0,
  'TEST 12 NEGATIVE: another authed user CANNOT see alice''s subscriber row'
);
reset role;

-- =============================================================================
-- TEST 13: locality_digest_subscribers — duplicate (email, locality_id) → unique
-- =============================================================================
select throws_ok(
  $$ insert into public.locality_digest_subscribers
       (email, locality_id, locale, user_id)
     values (
       'p2_alice@test.local',
       '10000000-0000-0000-0000-000000000001',
       'en',
       '11111111-1111-1111-1111-111111111111'
     ) $$,
  '23505',
  null,
  'TEST 13 NEGATIVE: duplicate (email, locality_id) raises unique'
);

-- =============================================================================
-- TEST 14: crisis_events — non-editorial INSERT → denied (RLS rejects 0 rows
--          via with-check; raises 42501 here because user_id check fails)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to '11111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.crisis_events
       (slug, declared_by, category)
     values (
       'a-fake-crisis',
       '11111111-1111-1111-1111-111111111111',
       'mental_health'
     ) $$,
  '42501',
  null,
  'TEST 14 NEGATIVE: non-editorial authed user CANNOT insert into crisis_events'
);
reset role;

-- =============================================================================
-- TEST 15: crisis_events — editorial INSERT → allowed
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'e0000000-0000-0000-0000-000000000001';
select lives_ok(
  $$ insert into public.crisis_events
       (slug, declared_by, category, helplines_jsonb)
     values (
       'p2-test-crisis-1',
       'e0000000-0000-0000-0000-000000000001',
       'mental_health',
       '[{"name":"iCall","phone":"9152987821"}]'::jsonb
     ) $$,
  'TEST 15 POSITIVE: editorial CAN insert crisis_events'
);
reset role;

-- =============================================================================
-- TEST 16: ai_suggestions — anon SELECT denied
-- =============================================================================
insert into public.ai_suggestions (surface, kind, payload_jsonb)
values ('social_drafter', 'social_post_draft', '{"x":[]}'::jsonb);

set local role anon;
select is(
  (select count(*)::int from public.ai_suggestions),
  0,
  'TEST 16 NEGATIVE: anon sees 0 rows of ai_suggestions'
);
reset role;

-- =============================================================================
-- TEST 17: editorial_inbox — non-editorial SELECT → 0 rows
-- =============================================================================
-- seed an inbox row first (as superuser)
insert into public.editorial_inbox (ai_suggestion_id, assigned_to)
select id, 'e0000000-0000-0000-0000-000000000001'
from   public.ai_suggestions
where  surface = 'social_drafter'
limit  1;

set local role authenticated;
set local "request.jwt.claim.sub" to '11111111-1111-1111-1111-111111111111';
select is(
  (select count(*)::int from public.editorial_inbox),
  0,
  'TEST 17 NEGATIVE: non-editorial authed user sees 0 rows of editorial_inbox'
);
reset role;

-- =============================================================================
-- TEST 18: editorial_inbox sync trigger — accept flips ai_suggestions.status
-- =============================================================================
update public.editorial_inbox
set    decision = 'accept',
       decided_at = now(),
       decision_note = 'looks good'
where  ai_suggestion_id = (select id from public.ai_suggestions
                           where surface = 'social_drafter' limit 1);

select is(
  (select status from public.ai_suggestions
   where surface = 'social_drafter' limit 1),
  'accepted',
  'TEST 18 POSITIVE: editorial_inbox.decision=accept syncs ai_suggestions.status=accepted'
);

-- =============================================================================
-- TEST 19: story_to_vastra_clickthroughs — authed user CANNOT direct-insert
--          (writes happen via server action with elevated privileges)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to '11111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.story_to_vastra_clickthroughs
       (story_post_id, user_id, locale)
     values (
       'a1111111-1111-1111-1111-111111111111',  -- not a story but FK fine for this test
       '11111111-1111-1111-1111-111111111111',
       'en'
     ) $$,
  '42501',
  null,
  'TEST 19 NEGATIVE: authed user CANNOT direct-insert story_to_vastra_clickthroughs'
);
reset role;

-- =============================================================================
-- TEST 20: posts.type='inspiration' is now allowed (CHECK accepts new value)
-- =============================================================================
select lives_ok(
  $$ insert into public.posts
       (id, type, slug, author_id, source_lang, visibility, moderation_status, tags)
     values (
       'b2222222-2222-2222-2222-222222222223',
       'inspiration',
       'p2-check-inspiration-allowed',
       '22222222-2222-2222-2222-222222222222',
       'en', 'public', 'visible', '{}'
     ) $$,
  'TEST 20 POSITIVE: posts.type=inspiration is allowed by updated CHECK'
);

-- =============================================================================
-- Finish
-- =============================================================================
select * from finish();
rollback;
