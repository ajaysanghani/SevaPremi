-- pgTAP test: portfolio_items (ADR 020, P4 Slice H).
-- Run with: supabase test db  (requires Docker)
-- Targets 20260710000001_p4_portfolio_items
--     and 20260710000002_p4_profile_items_update_guard.
--
-- Covers:
--   portfolio_items — owner round-trips an item under RLS;
--                     CHECK negatives (unknown kind, oversize/blank title,
--                     oversize description, schemeless url);
--                     cap negative (21st item rejected by the trigger);
--                     non-owner cannot INSERT for someone else (42501);
--                     non-owner/anon see public items ONLY (private invisible);
--                     non-owner UPDATE is a silent no-op (RLS USING filters);
--                     anon INSERT rejected (42501);
--                     flipping visibility to private removes the public surface;
--                     UPDATE guard — re-parenting rejected for owner AND
--                     moderator, incl. onto an at-cap member (42501); moderator
--                     cannot publish a private item (42501); moderator unlist
--                     still works; owner still publishes their own.

begin;

create extension if not exists pgtap with schema extensions;

select plan(27);

-- =============================================================================
-- SEED: auth.users (trigger fills public.profiles)
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  ('a5555555-5555-5555-5555-555555555555', 'esha-pf@test.local',
   jsonb_build_object('username', 'esha_pf')),
  ('b5555555-5555-5555-5555-555555555555', 'farid-pf@test.local',
   jsonb_build_object('username', 'farid_pf')),
  ('c5555555-5555-5555-5555-555555555555', 'mira-pf@test.local',
   jsonb_build_object('username', 'mira_pf'));

-- mira holds the platform-wide moderator role (can_moderate() = true).
insert into public.platform_roles (user_id, role, granted_by) values
  ('c5555555-5555-5555-5555-555555555555', 'moderator',
   'c5555555-5555-5555-5555-555555555555');

-- =============================================================================
-- Owner: round-trip + CHECK/cap negatives
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a5555555-5555-5555-5555-555555555555';

-- 1. owner inserts a public item (full shape: url + date)
select lives_ok(
  $$ insert into public.portfolio_items (profile_id, kind, title, description, url, happened_on, visibility)
     values ('a5555555-5555-5555-5555-555555555555', 'article',
             'Lake-sensor pilot writeup', 'Field notes from the Patdi lake-sensor pilot',
             'https://example.org/lake-sensors', '2026-03-15', 'public') $$,
  'portfolio_items: owner inserts a public item'
);

-- 2. …and reads the title back intact (round-trip)
select is(
  (select title from public.portfolio_items
   where profile_id = 'a5555555-5555-5555-5555-555555555555'
     and title = 'Lake-sensor pilot writeup'),
  'Lake-sensor pilot writeup',
  'portfolio_items: title round-trips for the owner'
);

-- 3. owner inserts a PRIVATE item (for the visibility negatives below)
select lives_ok(
  $$ insert into public.portfolio_items (profile_id, kind, title)
     values ('a5555555-5555-5555-5555-555555555555', 'talk',
             'Draft talk on ward water budgets') $$,
  'portfolio_items: owner inserts a private (default) item'
);

-- 4. NEGATIVE: unknown kind rejected by the CHECK
select throws_ok(
  $$ insert into public.portfolio_items (profile_id, kind, title)
     values ('a5555555-5555-5555-5555-555555555555', 'selfie', 'Nice try') $$,
  '23514',
  null,
  'portfolio_items: unknown kind fails the CHECK'
);

-- 5. NEGATIVE: title over 120 chars rejected
select throws_ok(
  $$ insert into public.portfolio_items (profile_id, kind, title)
     values ('a5555555-5555-5555-5555-555555555555', 'project', repeat('x', 121)) $$,
  '23514',
  null,
  'portfolio_items: 121-char title fails the CHECK'
);

-- 6. NEGATIVE: whitespace-only title rejected
select throws_ok(
  $$ insert into public.portfolio_items (profile_id, kind, title)
     values ('a5555555-5555-5555-5555-555555555555', 'project', '   ') $$,
  '23514',
  null,
  'portfolio_items: blank title fails the CHECK'
);

-- 7. NEGATIVE: description over 500 chars rejected
select throws_ok(
  $$ insert into public.portfolio_items (profile_id, kind, title, description)
     values ('a5555555-5555-5555-5555-555555555555', 'project', 'Long story', repeat('x', 501)) $$,
  '23514',
  null,
  'portfolio_items: 501-char description fails the CHECK'
);

-- 8. NEGATIVE: schemeless url rejected
select throws_ok(
  $$ insert into public.portfolio_items (profile_id, kind, title, url)
     values ('a5555555-5555-5555-5555-555555555555', 'project', 'Linked work', 'example.org/work') $$,
  '23514',
  null,
  'portfolio_items: url without http(s) scheme fails the CHECK'
);

-- 9. owner tops up to the 20-item cap (2 rows so far + 18 fillers)
select lives_ok(
  $$ insert into public.portfolio_items (profile_id, kind, title)
     select 'a5555555-5555-5555-5555-555555555555', 'project', 'Filler item ' || g
     from generate_series(1, 18) g $$,
  'portfolio_items: owner reaches the 20-item cap'
);

-- 10. NEGATIVE: the 21st item is rejected by the cap trigger
select throws_ok(
  $$ insert into public.portfolio_items (profile_id, kind, title)
     values ('a5555555-5555-5555-5555-555555555555', 'project', 'One too many') $$,
  '23514',
  null,
  'portfolio_items: 21st item fails the cap trigger'
);
reset role;

-- =============================================================================
-- Non-owner: public visible; private invisible; writes blocked
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b5555555-5555-5555-5555-555555555555';

-- 11. public item visible to another member
select is(
  (select count(*)::int from public.portfolio_items
   where profile_id = 'a5555555-5555-5555-5555-555555555555'
     and title = 'Lake-sensor pilot writeup'),
  1,
  'portfolio_items: public item visible to another member'
);

-- 12. NEGATIVE: private item invisible to another member
select is(
  (select count(*)::int from public.portfolio_items
   where profile_id = 'a5555555-5555-5555-5555-555555555555'
     and title = 'Draft talk on ward water budgets'),
  0,
  'portfolio_items: private item invisible to another member'
);

-- 13. NEGATIVE: cannot insert an item for someone else
select throws_ok(
  $$ insert into public.portfolio_items (profile_id, kind, title)
     values ('a5555555-5555-5555-5555-555555555555', 'award', 'Hijacked trophy') $$,
  '42501',
  null,
  'portfolio_items: non-owner INSERT for someone else is rejected'
);

-- 14. NEGATIVE: non-owner UPDATE is a silent no-op (RLS USING filters the row)
select lives_ok(
  $$ update public.portfolio_items set title = 'hijacked'
     where profile_id = 'a5555555-5555-5555-5555-555555555555'
       and title = 'Lake-sensor pilot writeup' $$,
  'portfolio_items: non-owner UPDATE does not error'
);
reset role;

-- =============================================================================
-- Anon: read contract mirrors the signed-out /u/[username] page
-- =============================================================================
set local role anon;
-- Clear the sub claim left by the farid block so this section runs truly
-- anonymous (set local survives reset role within the transaction).
set local "request.jwt.claim.sub" to '';

-- 15. anon sees the public item
select is(
  (select count(*)::int from public.portfolio_items
   where profile_id = 'a5555555-5555-5555-5555-555555555555'
     and title = 'Lake-sensor pilot writeup'),
  1,
  'portfolio_items: anon sees a public item'
);

-- 16. NEGATIVE: anon cannot see the private item
select is(
  (select count(*)::int from public.portfolio_items
   where profile_id = 'a5555555-5555-5555-5555-555555555555'
     and title = 'Draft talk on ward water budgets'),
  0,
  'portfolio_items: anon cannot see a private item'
);

-- 17. NEGATIVE: anon cannot insert
select throws_ok(
  $$ insert into public.portfolio_items (profile_id, kind, title)
     values ('a5555555-5555-5555-5555-555555555555', 'project', 'Anon item') $$,
  '42501',
  null,
  'portfolio_items: anon INSERT is rejected'
);
reset role;

-- =============================================================================
-- Owner again: hijack no-op'd; going private leaves the public surface
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a5555555-5555-5555-5555-555555555555';

-- 18. the non-owner UPDATE above changed nothing
select is(
  (select count(*)::int from public.portfolio_items
   where profile_id = 'a5555555-5555-5555-5555-555555555555'
     and title = 'Lake-sensor pilot writeup'),
  1,
  'portfolio_items: item unchanged after non-owner UPDATE attempt'
);

-- 19. owner pauses the item (visibility -> private)
select lives_ok(
  $$ update public.portfolio_items set visibility = 'private'
     where profile_id = 'a5555555-5555-5555-5555-555555555555'
       and title = 'Lake-sensor pilot writeup' $$,
  'portfolio_items: owner flips an item to private'
);
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to 'b5555555-5555-5555-5555-555555555555';

-- 20. NEGATIVE: a private item is no longer publicly visible
select is(
  (select count(*)::int from public.portfolio_items
   where profile_id = 'a5555555-5555-5555-5555-555555555555'
     and title = 'Lake-sensor pilot writeup'),
  0,
  'portfolio_items: item flipped private is invisible to others'
);
reset role;

-- =============================================================================
-- UPDATE guard (20260710000002): moderation can unlist — never re-parent
-- or publish. State here: esha sits AT the 20-item cap, every item private;
-- farid has no rows.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b5555555-5555-5555-5555-555555555555';

-- 21. farid posts one public item of his own (the moderation target below)
select lives_ok(
  $$ insert into public.portfolio_items (profile_id, kind, title, visibility)
     values ('b5555555-5555-5555-5555-555555555555', 'project',
             'Ward compost pilot', 'public') $$,
  'portfolio_items: second member inserts a public item'
);
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to 'c5555555-5555-5555-5555-555555555555';

-- 22. NEGATIVE: a moderator cannot re-parent farid's item onto esha — who is
--     AT the 20-item cap. The cap trigger only fires BEFORE INSERT, so before
--     the guard this landed a 21st item in her portfolio (USING doubled as
--     the new-row check and can_moderate() satisfied it)
select throws_ok(
  $$ update public.portfolio_items
     set profile_id = 'a5555555-5555-5555-5555-555555555555'
     where profile_id = 'b5555555-5555-5555-5555-555555555555'
       and title = 'Ward compost pilot' $$,
  '42501',
  null,
  'portfolio_items: moderator re-parent is rejected'
);

-- 23. NEGATIVE: a moderator cannot publish a member's private draft
select throws_ok(
  $$ update public.portfolio_items set visibility = 'public'
     where profile_id = 'a5555555-5555-5555-5555-555555555555'
       and title = 'Draft talk on ward water budgets' $$,
  '42501',
  null,
  'portfolio_items: moderator cannot flip a private item public'
);

-- 24. a moderator CAN unlist a public item (the ADR 020 moderation mandate)
select lives_ok(
  $$ update public.portfolio_items set visibility = 'private'
     where profile_id = 'b5555555-5555-5555-5555-555555555555'
       and title = 'Ward compost pilot' $$,
  'portfolio_items: moderator unlists a public item'
);

-- 25. …and the unlist actually landed (not a silent no-op)
select is(
  (select visibility from public.portfolio_items
   where profile_id = 'b5555555-5555-5555-5555-555555555555'
     and title = 'Ward compost pilot'),
  'private',
  'portfolio_items: moderator unlist landed'
);
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to 'a5555555-5555-5555-5555-555555555555';

-- 26. the owner still publishes their own private item (guard exempts owner)
select lives_ok(
  $$ update public.portfolio_items set visibility = 'public'
     where profile_id = 'a5555555-5555-5555-5555-555555555555'
       and title = 'Lake-sensor pilot writeup' $$,
  'portfolio_items: owner republishes their own item'
);

-- 27. NEGATIVE: the owner cannot re-parent their own item
select throws_ok(
  $$ update public.portfolio_items
     set profile_id = 'b5555555-5555-5555-5555-555555555555'
     where profile_id = 'a5555555-5555-5555-5555-555555555555'
       and title = 'Lake-sensor pilot writeup' $$,
  '42501',
  null,
  'portfolio_items: owner re-parent attempt is rejected'
);
reset role;

select * from finish();
rollback;
