-- pgTAP test: member_opportunities (ADR 019, P4 Slice G).
-- Run with: supabase test db  (requires Docker)
-- Targets 20260707000002_p4_member_opportunities
--     and 20260710000002_p4_profile_items_update_guard.
--
-- Covers:
--   member_opportunities — owner round-trips an ask under RLS;
--                          CHECK negatives (unknown kind, oversize/blank description);
--                          PK negative (one row per kind per member);
--                          non-owner cannot INSERT for someone else (42501);
--                          non-owner/anon see public+active rows ONLY
--                          (private invisible, fulfilled invisible);
--                          non-owner UPDATE is a silent no-op (RLS USING filters);
--                          anon INSERT rejected (42501);
--                          UPDATE guard — re-parenting rejected for owner AND
--                          moderator (42501); moderator cannot publish a private
--                          ask or republish a fulfilled one (42501); moderator
--                          unlist still works; owner still publishes their own.

begin;

create extension if not exists pgtap with schema extensions;

select plan(25);

-- =============================================================================
-- SEED: auth.users (trigger fills public.profiles)
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  ('a4444444-4444-4444-4444-444444444444', 'esha-mo@test.local',
   jsonb_build_object('username', 'esha_mo')),
  ('b4444444-4444-4444-4444-444444444444', 'farid-mo@test.local',
   jsonb_build_object('username', 'farid_mo')),
  ('c4444444-4444-4444-4444-444444444444', 'mira-mo@test.local',
   jsonb_build_object('username', 'mira_mo'));

-- mira holds the platform-wide moderator role (can_moderate() = true).
insert into public.platform_roles (user_id, role, granted_by) values
  ('c4444444-4444-4444-4444-444444444444', 'moderator',
   'c4444444-4444-4444-4444-444444444444');

-- =============================================================================
-- Owner: round-trip + CHECK/PK negatives
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a4444444-4444-4444-4444-444444444444';

-- 1. owner inserts a public active ask
select lives_ok(
  $$ insert into public.member_opportunities (profile_id, seeking_kind, description, status, visibility)
     values ('a4444444-4444-4444-4444-444444444444', 'mentor',
             'Looking for a mentor in water governance', 'active', 'public') $$,
  'member_opportunities: owner inserts a public active ask'
);

-- 2. …and reads the description back intact (round-trip)
select is(
  (select description from public.member_opportunities
   where profile_id = 'a4444444-4444-4444-4444-444444444444'
     and seeking_kind = 'mentor'),
  'Looking for a mentor in water governance',
  'member_opportunities: description round-trips for the owner'
);

-- 3. owner inserts a PRIVATE ask (for the visibility negatives below)
select lives_ok(
  $$ insert into public.member_opportunities (profile_id, seeking_kind, description, status, visibility)
     values ('a4444444-4444-4444-4444-444444444444', 'funding',
             'Seed support for a lake-sensor pilot', 'active', 'private') $$,
  'member_opportunities: owner inserts a private ask'
);

-- 4. NEGATIVE: unknown seeking_kind rejected by the CHECK
select throws_ok(
  $$ insert into public.member_opportunities (profile_id, seeking_kind, description)
     values ('a4444444-4444-4444-4444-444444444444', 'landlord', 'Nice try') $$,
  '23514',
  null,
  'member_opportunities: unknown seeking_kind fails the CHECK'
);

-- 5. NEGATIVE: description over 500 chars rejected
select throws_ok(
  $$ insert into public.member_opportunities (profile_id, seeking_kind, description)
     values ('a4444444-4444-4444-4444-444444444444', 'volunteer', repeat('x', 501)) $$,
  '23514',
  null,
  'member_opportunities: 501-char description fails the CHECK'
);

-- 6. NEGATIVE: whitespace-only description rejected
select throws_ok(
  $$ insert into public.member_opportunities (profile_id, seeking_kind, description)
     values ('a4444444-4444-4444-4444-444444444444', 'volunteer', '   ') $$,
  '23514',
  null,
  'member_opportunities: blank description fails the CHECK'
);

-- 7. NEGATIVE: one row per kind per member (PK)
select throws_ok(
  $$ insert into public.member_opportunities (profile_id, seeking_kind, description)
     values ('a4444444-4444-4444-4444-444444444444', 'mentor', 'A second mentor ask') $$,
  '23505',
  null,
  'member_opportunities: duplicate (profile, kind) fails the PK'
);
reset role;

-- =============================================================================
-- Non-owner: public+active visible; private invisible; writes blocked
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'b4444444-4444-4444-4444-444444444444';

-- 8. public active ask visible to another member (discovery contract)
select is(
  (select count(*)::int from public.member_opportunities
   where profile_id = 'a4444444-4444-4444-4444-444444444444'
     and seeking_kind = 'mentor'),
  1,
  'member_opportunities: public active ask visible to another member'
);

-- 9. NEGATIVE: private ask invisible to another member
select is(
  (select count(*)::int from public.member_opportunities
   where profile_id = 'a4444444-4444-4444-4444-444444444444'
     and seeking_kind = 'funding'),
  0,
  'member_opportunities: private ask invisible to another member'
);

-- 10. NEGATIVE: cannot insert an ask for someone else
select throws_ok(
  $$ insert into public.member_opportunities (profile_id, seeking_kind, description)
     values ('a4444444-4444-4444-4444-444444444444', 'intern', 'Hijacked ask') $$,
  '42501',
  null,
  'member_opportunities: non-owner INSERT for someone else is rejected'
);

-- 11. NEGATIVE: non-owner UPDATE is a silent no-op (RLS USING filters the row)
select lives_ok(
  $$ update public.member_opportunities set description = 'hijacked'
     where profile_id = 'a4444444-4444-4444-4444-444444444444'
       and seeking_kind = 'mentor' $$,
  'member_opportunities: non-owner UPDATE does not error'
);
reset role;

-- =============================================================================
-- Anon: read contract mirrors the signed-out /members directory
-- =============================================================================
set local role anon;
-- Clear the sub claim left by the farid block so this section runs truly
-- anonymous (set local survives reset role within the transaction).
set local "request.jwt.claim.sub" to '';

-- 12. anon sees the public active ask
select is(
  (select count(*)::int from public.member_opportunities
   where profile_id = 'a4444444-4444-4444-4444-444444444444'
     and seeking_kind = 'mentor'),
  1,
  'member_opportunities: anon sees a public active ask'
);

-- 13. NEGATIVE: anon cannot see the private ask
select is(
  (select count(*)::int from public.member_opportunities
   where profile_id = 'a4444444-4444-4444-4444-444444444444'
     and seeking_kind = 'funding'),
  0,
  'member_opportunities: anon cannot see a private ask'
);

-- 14. NEGATIVE: anon cannot insert
select throws_ok(
  $$ insert into public.member_opportunities (profile_id, seeking_kind, description)
     values ('a4444444-4444-4444-4444-444444444444', 'collaborator', 'Anon ask') $$,
  '42501',
  null,
  'member_opportunities: anon INSERT is rejected'
);
reset role;

-- =============================================================================
-- Owner again: hijack no-op'd; fulfilled leaves the public surface
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a4444444-4444-4444-4444-444444444444';

-- 15. the non-owner UPDATE above changed nothing
select is(
  (select description from public.member_opportunities
   where profile_id = 'a4444444-4444-4444-4444-444444444444'
     and seeking_kind = 'mentor'),
  'Looking for a mentor in water governance',
  'member_opportunities: ask unchanged after non-owner UPDATE attempt'
);

-- 16. owner marks the ask fulfilled
select lives_ok(
  $$ update public.member_opportunities set status = 'fulfilled'
     where profile_id = 'a4444444-4444-4444-4444-444444444444'
       and seeking_kind = 'mentor' $$,
  'member_opportunities: owner marks an ask fulfilled'
);
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to 'b4444444-4444-4444-4444-444444444444';

-- 17. NEGATIVE: a fulfilled ask is no longer publicly visible
select is(
  (select count(*)::int from public.member_opportunities
   where profile_id = 'a4444444-4444-4444-4444-444444444444'
     and seeking_kind = 'mentor'),
  0,
  'member_opportunities: fulfilled ask invisible to others'
);
reset role;

-- =============================================================================
-- UPDATE guard (20260710000002): moderation can unlist — never re-parent
-- or publish. State here: esha's mentor ask is (public, fulfilled), her
-- funding ask is (private, active); farid has no rows.
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a4444444-4444-4444-4444-444444444444';

-- 18. owner posts a fresh public active ask (the moderation target below)
select lives_ok(
  $$ insert into public.member_opportunities (profile_id, seeking_kind, description, status, visibility)
     values ('a4444444-4444-4444-4444-444444444444', 'collaborator',
             'Collaborators for a ward water-budget pilot', 'active', 'public') $$,
  'member_opportunities: owner posts a second public active ask'
);

-- 19. NEGATIVE: the owner cannot re-parent their own ask
select throws_ok(
  $$ update public.member_opportunities
     set profile_id = 'b4444444-4444-4444-4444-444444444444'
     where profile_id = 'a4444444-4444-4444-4444-444444444444'
       and seeking_kind = 'collaborator' $$,
  '42501',
  null,
  'member_opportunities: owner re-parent attempt is rejected'
);
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to 'c4444444-4444-4444-4444-444444444444';

-- 20. NEGATIVE: a moderator cannot re-parent a member's ask (before the
--     guard this succeeded — USING doubled as the new-row check and
--     can_moderate() satisfied it)
select throws_ok(
  $$ update public.member_opportunities
     set profile_id = 'b4444444-4444-4444-4444-444444444444'
     where profile_id = 'a4444444-4444-4444-4444-444444444444'
       and seeking_kind = 'collaborator' $$,
  '42501',
  null,
  'member_opportunities: moderator re-parent is rejected'
);

-- 21. NEGATIVE: a moderator cannot publish a member's private draft
select throws_ok(
  $$ update public.member_opportunities set visibility = 'public'
     where profile_id = 'a4444444-4444-4444-4444-444444444444'
       and seeking_kind = 'funding' $$,
  '42501',
  null,
  'member_opportunities: moderator cannot flip a private ask public'
);

-- 22. NEGATIVE: nor republish via status — the mentor ask is
--     visibility='public' but status='fulfilled', i.e. off the public
--     surface; status → 'active' would put it back
select throws_ok(
  $$ update public.member_opportunities set status = 'active'
     where profile_id = 'a4444444-4444-4444-4444-444444444444'
       and seeking_kind = 'mentor' $$,
  '42501',
  null,
  'member_opportunities: moderator cannot republish a fulfilled ask'
);

-- 23. a moderator CAN unlist a public ask (the ADR 019 moderation mandate)
select lives_ok(
  $$ update public.member_opportunities set visibility = 'private'
     where profile_id = 'a4444444-4444-4444-4444-444444444444'
       and seeking_kind = 'collaborator' $$,
  'member_opportunities: moderator unlists a public ask'
);

-- 24. …and the unlist actually landed (not a silent no-op)
select is(
  (select visibility from public.member_opportunities
   where profile_id = 'a4444444-4444-4444-4444-444444444444'
     and seeking_kind = 'collaborator'),
  'private',
  'member_opportunities: moderator unlist landed'
);
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to 'a4444444-4444-4444-4444-444444444444';

-- 25. the owner still publishes their own private draft (guard exempts owner)
select lives_ok(
  $$ update public.member_opportunities set visibility = 'public'
     where profile_id = 'a4444444-4444-4444-4444-444444444444'
       and seeking_kind = 'funding' $$,
  'member_opportunities: owner publishes their own private ask'
);
reset role;

select * from finish();
rollback;
