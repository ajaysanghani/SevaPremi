-- Fix: infinite RLS recursion (42P17) between action_circles and
-- action_circle_members, shipped in the v2 c8 cutover (20260523000009):
--
--   action_circles_select        -> exists(action_circle_members)  [members RLS fires]
--   action_circle_members_select -> exists(action_circles)         [circles RLS fires] -> loop
--
-- The members insert/update policies also self-query action_circle_members,
-- which re-enters the members select policy -> same loop. In production this
-- made every anon/authenticated read of either table raise 42P17 — the
-- /action-circles directory renders empty and profile "Action Circles"
-- sections show nothing.
--
-- Fix pattern (same as the C0 role helpers): SECURITY DEFINER helpers that
-- read the tables WITHOUT re-entering RLS, then recreate the five policies on
-- top of them. Semantics preserved, with one deliberate tightening: membership
-- checks now require left_at is null (a member who left no longer reads
-- private circles or acts as leader).

-- ---------------------------------------------------------------------------
-- 1. Helpers (definer = owner reads bypass RLS — no recursion)
-- ---------------------------------------------------------------------------
create or replace function public.is_circle_member(_circle_id uuid)
returns boolean
language sql
stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.action_circle_members
    where circle_id = _circle_id
      and profile_id = auth.uid()
      and left_at is null
  );
$$;

create or replace function public.is_circle_leader(_circle_id uuid)
returns boolean
language sql
stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.action_circle_members
    where circle_id = _circle_id
      and profile_id = auth.uid()
      and role = 'leader'
      and left_at is null
  );
$$;

create or replace function public.circle_is_public(_circle_id uuid)
returns boolean
language sql
stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.action_circles
    where id = _circle_id
      and visibility = 'public'
      and deleted_at is null
  );
$$;

grant execute on function public.is_circle_member(uuid) to anon, authenticated;
grant execute on function public.is_circle_leader(uuid) to anon, authenticated;
grant execute on function public.circle_is_public(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Recreate the cyclic policies on the helpers
-- ---------------------------------------------------------------------------
drop policy if exists "action_circles_select" on public.action_circles;
create policy "action_circles_select" on public.action_circles
  for select using (
    (visibility = 'public' and deleted_at is null)
    or created_by = auth.uid()
    or public.is_circle_member(id)
    or public.can_moderate()
  );

drop policy if exists "action_circles_update" on public.action_circles;
create policy "action_circles_update" on public.action_circles
  for update using (
    created_by = auth.uid()
    or public.is_circle_leader(id)
    or public.can_moderate()
  );

drop policy if exists "action_circle_members_select" on public.action_circle_members;
create policy "action_circle_members_select" on public.action_circle_members
  for select using (
    profile_id = auth.uid()
    or public.circle_is_public(circle_id)
    or public.can_moderate()
  );

drop policy if exists "action_circle_members_insert" on public.action_circle_members;
create policy "action_circle_members_insert" on public.action_circle_members
  for insert with check (
    auth.uid() is not null
    and (
      profile_id = auth.uid()
      or public.is_circle_leader(circle_id)
    )
  );

drop policy if exists "action_circle_members_update" on public.action_circle_members;
create policy "action_circle_members_update" on public.action_circle_members
  for update using (
    profile_id = auth.uid()
    or public.is_circle_leader(circle_id)
    or public.can_moderate()
  );
