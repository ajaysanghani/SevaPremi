-- pgTAP test: auth_can_see executes for every dispatched entity type.
--
-- Run with: supabase test db
--
-- Guards against the 20260609000001 regression where the 'action_circle' arm
-- referenced a nonexistent relation (public.circle_members) — plpgsql defers
-- name resolution, so the only way to catch it is to actually CALL the
-- function for each arm.

begin;

create extension if not exists pgtap with schema extensions;

select plan(21);

-- Calling with a random uuid exercises each arm's SQL (table + column names)
-- without needing seed rows; missing relations/columns would raise.
select lives_ok(
  format('select public.auth_can_see(%L, gen_random_uuid())', t),
  format('auth_can_see(%s) executes without error', t)
) from unnest(array[
  'content', 'action_circle', 'mission', 'local_circle', 'event',
  'stakeholder', 'profile', 'swavikas_track', 'unknown_type'
]) as t;

-- And the fixed arms resolve real visibility, not just "don't crash".
-- Seeds run as superuser (bypasses RLS); created_by / profile_id /
-- owner_profile_id carry no DB FKs, so bare uuids are fine.
insert into public.action_circles (id, slug, name, visibility, created_by) values
  ('c0ffee00-0000-0000-0000-000000000001', 'acs-test-circle', 'ACS Test Circle', 'public',
   'c0ffee00-0000-0000-0000-0000000000aa'),
  ('c0ffee00-0000-0000-0000-000000000002', 'acs-invited-circle', 'ACS Invited Circle', 'invited',
   'c0ffee00-0000-0000-0000-0000000000aa')
on conflict do nothing;

insert into public.action_circle_members (circle_id, profile_id, role) values
  ('c0ffee00-0000-0000-0000-000000000002', 'c0ffee00-0000-0000-0000-0000000000aa', 'leader')
on conflict do nothing;

insert into public.missions (id, slug, name, status, visibility, owner_profile_id, created_by) values
  ('c0ffee00-0000-0000-0000-000000000011', 'acs-draft-mission', 'ACS Draft Mission', 'draft', 'public',
   'c0ffee00-0000-0000-0000-0000000000cc', 'c0ffee00-0000-0000-0000-0000000000cc'),
  ('c0ffee00-0000-0000-0000-000000000012', 'acs-active-mission', 'ACS Active Mission', 'active', 'public',
   'c0ffee00-0000-0000-0000-0000000000cc', 'c0ffee00-0000-0000-0000-0000000000cc')
on conflict do nothing;

select is(
  public.auth_can_see('action_circle', 'c0ffee00-0000-0000-0000-000000000001'),
  true,
  'a public action circle is visible through auth_can_see'
);

-- ---------------------------------------------------------------------------
-- 42P17 regression (20260610000007): the circles<->members policy cycle is
-- broken via definer helpers; anon reads must not recurse.
-- ---------------------------------------------------------------------------
set local role anon;

select lives_ok(
  'select id from public.action_circles limit 1',
  'anon can select action_circles without policy recursion'
);

select lives_ok(
  'select circle_id from public.action_circle_members limit 1',
  'anon can select action_circle_members without policy recursion'
);

select ok(
  exists (select 1 from public.action_circles
          where id = 'c0ffee00-0000-0000-0000-000000000001'),
  'anon sees the public action circle through the recreated select policy'
);

reset role;

-- ---------------------------------------------------------------------------
-- Membership branch resolves action_circle_members.profile_id at runtime
-- (the 20260609000001 arm queried circle_members.user_id).
-- ---------------------------------------------------------------------------
set local role anon;
select is(
  public.auth_can_see('action_circle', 'c0ffee00-0000-0000-0000-000000000002'),
  false,
  'anon does not see an invited action circle'
);
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to 'c0ffee00-0000-0000-0000-0000000000bb';
select is(
  public.auth_can_see('action_circle', 'c0ffee00-0000-0000-0000-000000000002'),
  false,
  'a non-member does not see an invited action circle'
);

set local "request.jwt.claim.sub" to 'c0ffee00-0000-0000-0000-0000000000aa';
select is(
  public.auth_can_see('action_circle', 'c0ffee00-0000-0000-0000-000000000002'),
  true,
  'a member sees an invited action circle via action_circle_members'
);

-- ---------------------------------------------------------------------------
-- The production failure path: a reactions RLS insert on an action circle
-- (raised 42P01 "relation public.circle_members does not exist" before
-- 20260610000006).
-- ---------------------------------------------------------------------------
select lives_ok(
  $sql$ insert into public.reactions (entity_type, entity_id, user_id, kind)
        values ('action_circle', 'c0ffee00-0000-0000-0000-000000000001',
                'c0ffee00-0000-0000-0000-0000000000aa', 'like') $sql$,
  'a signed-in user can react to a public action circle through RLS'
);
select is(
  (select count(*)::int from public.reactions
   where entity_type = 'action_circle'
     and entity_id = 'c0ffee00-0000-0000-0000-000000000001'
     and user_id = 'c0ffee00-0000-0000-0000-0000000000aa'),
  1,
  'the reaction row landed'
);
reset role;

-- ---------------------------------------------------------------------------
-- Mission arm resolves owner_profile_id + status gating at runtime
-- (the 20260609000001 arm queried missions.created_by).
-- ---------------------------------------------------------------------------
set local role anon;
select is(
  public.auth_can_see('mission', 'c0ffee00-0000-0000-0000-000000000011'),
  false,
  'anon does not see a draft mission'
);
select is(
  public.auth_can_see('mission', 'c0ffee00-0000-0000-0000-000000000012'),
  true,
  'anon sees an active public mission'
);
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to 'c0ffee00-0000-0000-0000-0000000000cc';
select is(
  public.auth_can_see('mission', 'c0ffee00-0000-0000-0000-000000000011'),
  true,
  'the owner sees their own draft mission via owner_profile_id'
);
reset role;

select * from finish();
rollback;
