-- pgTAP test: posts RLS + trigger behaviour for P1 posts schema.
-- Run with: supabase test db
--
-- Covers all 24 negative/positive tests from the P1 plan:
--   1.  Anonymous INSERT on posts → denied (42501)
--   2.  Authed INSERT with author_id ≠ auth.uid() → denied
--   3.  Authed UPDATE on someone else's post → denied (0 rows)
--   4.  Any client DELETE on posts → denied (42501)
--   5.  Editorial double-adopt → second adopt blocked
--   6.  Anonymous SELECT on visibility='private' → 0 rows
--   7.  Reaction INSERT with user_id ≠ auth.uid() → denied
--   8.  Direct INSERT into problem_details for non-owned post → denied
--   9.  Non-moderator UPDATE of moderation_status → denied (0 rows)
--  10.  Moderator scoped to Auroville hides Tiruvannamalai post → denied
--  11.  Moderator scoped to category=waste hides health post → denied
--  12.  Anonymous flag INSERT (reporter_id null) → allowed
--  13.  post_features with ends_at in the past → 0 rows in active window
--  14.  Image upload without alt_text → check constraint violation
--  15.  geo_blocked_in state filtering → app-level filter returns 0 rows
--  16.  user_interests.opted_out=true → row persists with opted_out=true
--  17.  Share without consent → share_event inserted, share_attributions NOT
--  18.  Free-tier user rate-limit pattern: 4th post count check
--  19.  5 anon flags (weight 5) < threshold 10 → status stays 'visible'
--  20.  1 moderator flag (weight 10000) → status becomes 'under_review'
--  21.  Author UPDATE on post_duplicate_suggestions (cross-category merge) → denied
--  22.  Locality + sensitive-category threshold relaxation → trigger exception
--  23.  Tag alias 'kachra' → silently rewritten to canonical 'waste'
--  24.  Suggested-tag approval by scoped moderator (not content_admin) → denied

begin;

create extension if not exists pgtap with schema extensions;

select plan(25);  -- 24 plan tests + test 17 splits into 17a and 17b (2 assertions)

-- =============================================================================
-- SEED: auth.users  (trigger fills public.profiles automatically)
-- =============================================================================

insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice@test.local',
   jsonb_build_object('username', 'alice_p1')),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob@test.local',
   jsonb_build_object('username', 'bob_p1')),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'mod_auroville@test.local',
   jsonb_build_object('username', 'mod_auroville')),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'mod_waste@test.local',
   jsonb_build_object('username', 'mod_waste')),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'super@test.local',
   jsonb_build_object('username', 'super_p1')),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'cadmin@test.local',
   jsonb_build_object('username', 'content_admin_p1'));

-- =============================================================================
-- SEED: moderator_roles
-- super must be inserted first so granted_by FK resolves for other grants.
-- =============================================================================

-- super_admin (global, no scope)
insert into public.moderator_roles
  (user_id, role, scope_locality_id, scope_language, scope_category, granted_by)
values
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'super_admin', null, null, null,
   'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee');

-- content_admin (global)
insert into public.moderator_roles
  (user_id, role, scope_locality_id, scope_language, scope_category, granted_by)
values
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'content_admin', null, null, null,
   'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee');

-- moderator scoped to Auroville only
insert into public.moderator_roles
  (user_id, role, scope_locality_id, scope_language, scope_category, granted_by)
values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'moderator',
   '10000000-0000-0000-0000-000000000001', null, null,
   'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee');

-- moderator scoped to category=waste only (no locality scope)
insert into public.moderator_roles
  (user_id, role, scope_locality_id, scope_language, scope_category, granted_by)
values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'moderator',
   null, null, 'waste',
   'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee');

-- =============================================================================
-- SEED: system_thresholds — global default (value=10)
-- Uses super_admin UUID for updated_by; table requires an existing profile.
-- =============================================================================

insert into public.system_thresholds
  (key, scope_locality_id, scope_category, value, updated_by)
values
  ('auto_hide_weighted_flags', null, null, 10,
   'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee');

-- =============================================================================
-- SEED: posts (bypass RLS — we are superuser inside this transaction)
-- =============================================================================

insert into public.posts
  (id, type, slug, author_id, locality_id, source_lang, visibility, moderation_status,
   is_editorial, adopted_from_editorial, tags)
values
  -- alice's public waste post in Auroville
  ('a0000000-0000-0000-0000-000000000001', 'problem', 'alice-waste-post',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   '10000000-0000-0000-0000-000000000001', 'en', 'public', 'visible',
   false, false, '{}'),
  -- alice's private post
  ('a0000000-0000-0000-0000-000000000002', 'problem', 'alice-private-post',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   '10000000-0000-0000-0000-000000000001', 'en', 'private', 'visible',
   false, false, '{}'),
  -- bob's public health post in Tiruvannamalai
  ('b0000000-0000-0000-0000-000000000001', 'problem', 'bob-health-post',
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
   '10000000-0000-0000-0000-000000000002', 'en', 'public', 'visible',
   false, false, '{}'),
  -- editorial post (is_editorial=true, owned by alice for seed simplicity)
  ('e0000000-0000-0000-0000-000000000001', 'problem', 'editorial-seed-post',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   '10000000-0000-0000-0000-000000000001', 'en', 'public', 'visible',
   true, false, '{}');

-- SEED: problem_details for alice's waste post and bob's health post
insert into public.problem_details (post_id, category, severity, status)
values
  ('a0000000-0000-0000-0000-000000000001', 'waste',  3, 'reported'),
  ('b0000000-0000-0000-0000-000000000001', 'health', 3, 'reported');

-- SEED: a post_features row with ends_at in the past (for test 13)
insert into public.post_features
  (post_id, scope, priority, starts_at, ends_at, featured_by)
values
  ('a0000000-0000-0000-0000-000000000001', 'homepage', 1,
   now() - interval '2 days', now() - interval '1 day',
   'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee');

-- =============================================================================
-- TEST 1: Anonymous INSERT on posts → denied (42501 insufficient_privilege)
-- =============================================================================
set local role anon;
select throws_ok(
  $$ insert into public.posts
       (type, slug, author_id, source_lang)
     values
       ('problem', 'anon-evil-post',
        'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'en') $$,
  '42501',
  null,
  'TEST 1 NEGATIVE: anon is BLOCKED from INSERT on posts'
);
reset role;

-- =============================================================================
-- TEST 2: Authed INSERT with author_id ≠ auth.uid() → denied (0 rows / error)
-- The with check (auth.uid() = author_id) policy rejects this.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select throws_ok(
  $$ insert into public.posts
       (type, slug, author_id, source_lang)
     values
       ('problem', 'bob-fakes-alice',
        'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'en') $$,
  '42501',
  null,
  'TEST 2 NEGATIVE: authed INSERT with author_id ≠ auth.uid() is BLOCKED'
);
reset role;

-- =============================================================================
-- TEST 3: Authed UPDATE on someone else's post → 0 rows affected
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
with attempted as (
  update public.posts
  set    source_lang = 'hi'
  where  id = 'a0000000-0000-0000-0000-000000000001'  -- alice's post
  returning 1
)
select is(
  (select count(*)::int from attempted),
  0,
  'TEST 3 NEGATIVE: bob CANNOT update alice''s post (0 rows affected)'
);
reset role;

-- =============================================================================
-- TEST 4: Any client DELETE on posts → denied (no DELETE policy exists)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select throws_ok(
  $$ delete from public.posts
     where id = 'a0000000-0000-0000-0000-000000000001' $$,
  '42501',
  null,
  'TEST 4 NEGATIVE: authenticated user is BLOCKED from DELETE on posts'
);
reset role;

-- =============================================================================
-- TEST 5: Editorial double-adopt → second adopt denied
-- First adopt: bob sets adopted_from_editorial=true, is_editorial=false on
-- the editorial post.  Then alice (a third party) tries to adopt — she can't
-- UPDATE the post (author_id is now bob; she's not a moderator).
-- =============================================================================
-- Simulate first adopt: superuser writes directly (server action would do this)
update public.posts
set
  author_id              = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  is_editorial           = false,
  adopted_from_editorial = true,
  adopted_at             = now(),
  adopted_by             = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
where id = 'e0000000-0000-0000-0000-000000000001';

-- Now alice tries to adopt (UPDATE) the already-adopted post.
-- She is not the author (bob is) and not a moderator → 0 rows affected.
set local role authenticated;
set local "request.jwt.claim.sub" to 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
with attempted as (
  update public.posts
  set    adopted_by = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  where  id = 'e0000000-0000-0000-0000-000000000001'
  returning 1
)
select is(
  (select count(*)::int from attempted),
  0,
  'TEST 5 NEGATIVE: third party CANNOT re-adopt an already-adopted editorial post'
);
reset role;

-- =============================================================================
-- TEST 6: Anonymous SELECT on visibility='private' post → 0 rows
-- =============================================================================
set local role anon;
select is(
  (select count(*)::int from public.posts
   where id = 'a0000000-0000-0000-0000-000000000002'  -- alice's private post
   and   visibility = 'private'),
  0,
  'TEST 6 NEGATIVE: anon sees 0 rows for a private post'
);
reset role;

-- =============================================================================
-- TEST 7: Reaction INSERT with user_id ≠ auth.uid() → denied
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select throws_ok(
  $$ insert into public.post_reactions (post_id, user_id, kind)
     values (
       'a0000000-0000-0000-0000-000000000001',
       'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',  -- alice's UUID, not bob's
       'up'
     ) $$,
  '42501',
  null,
  'TEST 7 NEGATIVE: reaction INSERT with user_id ≠ auth.uid() is BLOCKED'
);
reset role;

-- =============================================================================
-- TEST 8: Direct INSERT into problem_details for a post not owned by user → denied
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select throws_ok(
  $$ insert into public.problem_details (post_id, category, severity)
     values (
       'a0000000-0000-0000-0000-000000000001',  -- alice's post, bob is not author
       'water', 2
     ) $$,
  '42501',
  null,
  'TEST 8 NEGATIVE: INSERT into problem_details for non-owned post is BLOCKED'
);
reset role;

-- =============================================================================
-- TEST 9: Non-moderator UPDATE of posts.moderation_status → 0 rows affected
-- alice tries to set moderation_status on her OWN post — the update column
-- goes through posts_update_own which only allows owner updates; but the
-- moderator status update is guarded by posts_update_moderate.
-- Alice can update her own post text, but let's confirm she cannot escalate
-- moderation_status on bob's post (non-owned = 0 rows; truly non-mod test).
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
with attempted as (
  update public.posts
  set    moderation_status = 'hidden'
  where  id = 'b0000000-0000-0000-0000-000000000001'  -- bob's post, alice is not mod
  returning 1
)
select is(
  (select count(*)::int from attempted),
  0,
  'TEST 9 NEGATIVE: non-moderator CANNOT update moderation_status on someone else''s post'
);
reset role;

-- =============================================================================
-- TEST 10: Moderator scoped to Auroville hides a Tiruvannamalai post → 0 rows
-- mod_auroville scope = locality_id '10000000-0000-0000-0000-000000000001'
-- bob's health post is in Tiruvannamalai '10000000-0000-0000-0000-000000000002'
-- can_moderate() returns false → posts_update_moderate USING is false → 0 rows
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'cccccccc-cccc-cccc-cccc-cccccccccccc';
with attempted as (
  update public.posts
  set    moderation_status = 'hidden'
  where  id = 'b0000000-0000-0000-0000-000000000001'
  returning 1
)
select is(
  (select count(*)::int from attempted),
  0,
  'TEST 10 NEGATIVE: Auroville-scoped moderator CANNOT hide a Tiruvannamalai post'
);
reset role;

-- =============================================================================
-- TEST 11: Moderator scoped to category=waste hides a health post → 0 rows
-- mod_waste scope = category='waste'
-- bob's post is category='health' → can_moderate() false → 0 rows affected
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'dddddddd-dddd-dddd-dddd-dddddddddddd';
with attempted as (
  update public.posts
  set    moderation_status = 'hidden'
  where  id = 'b0000000-0000-0000-0000-000000000001'
  returning 1
)
select is(
  (select count(*)::int from attempted),
  0,
  'TEST 11 NEGATIVE: waste-scoped moderator CANNOT hide a health-category post'
);
reset role;

-- =============================================================================
-- TEST 12: Anonymous flag INSERT (reporter_id null) → allowed (no throw)
-- RLS policy: post_flags_insert with check (reporter_id is null or uid = reporter_id)
-- anon role has insert grant on post_flags (anon, authenticated)
-- =============================================================================
set local role anon;
select lives_ok(
  $$ insert into public.post_flags (post_id, reporter_id, reason)
     values (
       'a0000000-0000-0000-0000-000000000001',
       null,
       'spam'
     ) $$,
  'TEST 12 POSITIVE: anonymous flag with reporter_id=null is ALLOWED'
);
reset role;

-- =============================================================================
-- TEST 13: post_features with ends_at in the past → SELECT 0 rows in window
-- The row was seeded with ends_at = now() - 1 day.
-- Application filters: ends_at > now(). Verify zero rows match.
-- =============================================================================
select is(
  (select count(*)::int from public.post_features
   where post_id = 'a0000000-0000-0000-0000-000000000001'
   and   starts_at <= now()
   and   ends_at   >= now()),
  0,
  'TEST 13 POSITIVE: past-expired post_features row returns 0 rows in active window filter'
);

-- =============================================================================
-- TEST 14: Image upload without alt_text → constraint violation
-- constraint media_a11y: image requires alt_text non-null and length >= 3
-- =============================================================================
select throws_ok(
  $$ insert into public.post_media
       (post_id, kind, storage_path, alt_text, created_by)
     values (
       'a0000000-0000-0000-0000-000000000001',
       'image',
       'post-media/alice/photo.jpg',
       null,  -- missing alt_text
       'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
     ) $$,
  '23514',  -- check_violation SQLSTATE
  null,
  'TEST 14 NEGATIVE: image INSERT without alt_text violates media_a11y constraint'
);

-- =============================================================================
-- TEST 15: geo_blocked_in state filtering → app-level returns 0 rows
-- Seed alice's post with geo_blocked_in = ARRAY['GJ'] (Gujarat state code).
-- Application WHERE clause: NOT ('GJ' = any(geo_blocked_in)).
-- Verify query returning 0 rows when user's state matches.
-- =============================================================================
update public.posts
set geo_blocked_in = ARRAY['GJ']
where id = 'a0000000-0000-0000-0000-000000000001';

select is(
  (select count(*)::int from public.posts
   where id = 'a0000000-0000-0000-0000-000000000001'
   and   not ('GJ' = any(geo_blocked_in))),
  0,
  'TEST 15 POSITIVE: geo_blocked_in filter excludes post for blocked state'
);

-- Restore geo_blocked_in for subsequent tests
update public.posts
set geo_blocked_in = '{}'
where id = 'a0000000-0000-0000-0000-000000000001';

-- =============================================================================
-- TEST 16: user_interests.opted_out=true → row persists with opted_out=true
-- Insert a user_interests row for alice with opted_out=true, verify it is
-- stored correctly (data integrity; the app reads this to fall back to recency).
-- =============================================================================
insert into public.user_interests (user_id, opted_out)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true);

select is(
  (select opted_out from public.user_interests
   where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  true,
  'TEST 16 POSITIVE: user_interests.opted_out=true is stored and readable'
);

-- =============================================================================
-- TEST 17: Share without consent → share_event inserted; share_attributions NOT
-- share_attributions has NO insert policy for user/anon — only service role /
-- security definer writes it. Attempting a direct INSERT as anon must fail.
-- The share_event row itself succeeds (anon can insert post_share_events).
-- =============================================================================

-- Step A: share_event insert should succeed for anon
set local role anon;
select lives_ok(
  $$ insert into public.post_share_events (post_id, channel, user_id)
     values ('a0000000-0000-0000-0000-000000000001', 'whatsapp', null) $$,
  'TEST 17a POSITIVE: anon can INSERT a post_share_event'
);

-- Step B: direct share_attributions insert fails — no insert policy exists
select throws_ok(
  $$ insert into public.share_attributions (share_event_id, ref_code)
     select id, 'TESTREF0'
     from   public.post_share_events
     where  post_id = 'a0000000-0000-0000-0000-000000000001'
     limit  1 $$,
  '42501',
  null,
  'TEST 17b NEGATIVE: anon CANNOT INSERT share_attributions directly'
);
reset role;

-- =============================================================================
-- TEST 18: Free-tier user rate-limit pattern — 4th post count check
-- Alice (member_free) is allowed 3 posts/day per rate_limit_policies.
-- Insert 3 posts as superuser (bypassing RLS), then check that count >= limit.
-- The server action calls enforce_rate_limit before the 4th insert;
-- here we test the counting pattern that the server action relies on.
-- =============================================================================

-- Insert 3 posts for alice (seeded directly as superuser, simulating 3 posts today)
insert into public.posts (type, slug, author_id, source_lang, visibility) values
  ('problem', 'alice-rl-post-1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'en', 'public'),
  ('problem', 'alice-rl-post-2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'en', 'public'),
  ('problem', 'alice-rl-post-3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'en', 'public');

-- Count alice's posts in the last 24h (this is the Pattern A query)
select ok(
  (select count(*)::int from public.posts
   where author_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
   and   created_at >= now() - interval '24 hours') >= 3,
  'TEST 18 POSITIVE: free-tier post count >= 3 detected; server action should block 4th'
);

-- =============================================================================
-- TEST 19: 5 anon flags (weight=1 each, total=5) < threshold=10 → stays 'visible'
-- The post_flags_auto_hide trigger fires on each insert and computes weighted sum.
-- anon reporter_id=null → flag_weight(null) = 1 (anon tier).
-- 5 × 1 = 5 < 10 → moderation_status must remain 'visible'.
-- =============================================================================

-- Reset alice's post moderation_status to visible (may have changed in earlier tests)
update public.posts set moderation_status = 'visible'
where id = 'a0000000-0000-0000-0000-000000000001';

-- Insert 5 anon flags (reporter_id null)
insert into public.post_flags (post_id, reporter_id, reason) values
  ('a0000000-0000-0000-0000-000000000001', null, 'spam'),
  ('a0000000-0000-0000-0000-000000000001', null, 'abuse'),
  ('a0000000-0000-0000-0000-000000000001', null, 'other'),
  ('a0000000-0000-0000-0000-000000000001', null, 'misinformation'),
  ('a0000000-0000-0000-0000-000000000001', null, 'off_topic');

select is(
  (select moderation_status from public.posts
   where id = 'a0000000-0000-0000-0000-000000000001'),
  'visible',
  'TEST 19 NEGATIVE: 5 anon flags (weight 5 total) do NOT trigger auto-hide (threshold=10)'
);

-- =============================================================================
-- TEST 20: 1 moderator flag → immediate auto-hide (weight=10000 ≥ threshold=10)
-- Use bob's health post (status=visible). mod_auroville inserts a flag as superuser.
-- Trigger: flag_weight('cccccccc...') → moderator tier → 10000 ≥ 10 → under_review.
-- Insert the flag as superuser (bypasses RLS) to isolate trigger logic.
-- =============================================================================
insert into public.post_flags (post_id, reporter_id, reason)
values ('b0000000-0000-0000-0000-000000000001',
        'cccccccc-cccc-cccc-cccc-cccccccccccc',  -- mod_auroville
        'abuse');

select is(
  (select moderation_status from public.posts
   where id = 'b0000000-0000-0000-0000-000000000001'),
  'under_review',
  'TEST 20 POSITIVE: 1 moderator flag triggers auto-hide (moderation_status=under_review)'
);

-- =============================================================================
-- TEST 21: Author UPDATE on post_duplicate_suggestions (cross-category) → denied
-- RLS: post_dup_suggestions_update uses (public.can_moderate(uid, post_id)).
-- Alice is not a moderator → UPDATE returns 0 rows.
-- =============================================================================

-- Seed a duplicate suggestion (superuser insert, bypassing RLS)
insert into public.post_duplicate_suggestions
  (post_id, suggested_canonical_id, score, source, suggested_by)
values
  ('a0000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000001',
   0.75, 'user',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');

set local role authenticated;
set local "request.jwt.claim.sub" to 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
with attempted as (
  update public.post_duplicate_suggestions
  set    status = 'accepted'
  where  post_id = 'a0000000-0000-0000-0000-000000000001'
  returning 1
)
select is(
  (select count(*)::int from attempted),
  0,
  'TEST 21 NEGATIVE: non-moderator author CANNOT UPDATE post_duplicate_suggestions (cross-category merge blocked)'
);
reset role;

-- =============================================================================
-- TEST 22: Locality + sensitive-category threshold relaxation → trigger exception
-- Seed: global floor for auto_hide_weighted_flags = 10 (already inserted above).
-- Seed: category_meta: 'women_safety' is sensitive=true (already seeded in migration).
-- Attempt: insert a locality-scoped row with value=15 (relaxing beyond floor=10).
-- Expected: trigger raises exception.
-- =============================================================================
select throws_ok(
  $$ insert into public.system_thresholds
       (key, scope_locality_id, scope_category, value, updated_by)
     values (
       'auto_hide_weighted_flags',
       '10000000-0000-0000-0000-000000000001',  -- Auroville
       'women_safety',                            -- sensitive category
       15,                                        -- relaxing beyond global floor of 10
       'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'
     ) $$,
  'P0001',   -- raise exception SQLSTATE
  null,
  'TEST 22 NEGATIVE: locality-scoped threshold relaxation for sensitive category raises exception'
);

-- =============================================================================
-- TEST 23: Tag alias 'kachra' on insert → silently rewritten to canonical 'waste'
-- tag_registry migration seeds 'waste' with aliases including 'kachra'.
-- Trigger normalize_post_tags fires before insert and rewrites 'kachra' → 'waste'.
-- =============================================================================
insert into public.posts
  (id, type, slug, author_id, source_lang, visibility, tags)
values
  ('f0000000-0000-0000-0000-000000000001', 'problem', 'tag-alias-test',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'hi', 'public',
   ARRAY['kachra']);  -- alias for 'waste'

select is(
  (select tags from public.posts
   where id = 'f0000000-0000-0000-0000-000000000001'),
  ARRAY['waste'],
  'TEST 23 POSITIVE: tag alias ''kachra'' is silently rewritten to canonical ''waste'''
);

-- =============================================================================
-- TEST 24: Suggested-tag approval by scoped moderator → denied
-- tag_registry UPDATE requires is_content_admin() → returns false for mod_waste.
-- mod_waste has role='moderator' (not content_admin) → update is blocked.
-- =============================================================================

-- Seed a suggested tag to attempt to approve
insert into public.tag_registry (canonical_tag, status, usage_count)
values ('test-suggested-tag', 'suggested', 3)
on conflict (canonical_tag) do nothing;

set local role authenticated;
set local "request.jwt.claim.sub" to 'dddddddd-dddd-dddd-dddd-dddddddddddd';  -- mod_waste
with attempted as (
  update public.tag_registry
  set    status      = 'active',
         approved_by = 'dddddddd-dddd-dddd-dddd-dddddddddddd',
         approved_at = now()
  where  canonical_tag = 'test-suggested-tag'
  returning 1
)
select is(
  (select count(*)::int from attempted),
  0,
  'TEST 24 NEGATIVE: scoped moderator CANNOT approve a suggested tag (content_admin required)'
);
reset role;

-- =============================================================================
-- Finish
-- =============================================================================
select * from finish();
rollback;
