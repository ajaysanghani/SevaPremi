-- =============================================================================
-- P3.3 Slice 0 · Remove the ≤3 SevaLeader cap on Action Circles
--
-- Decision (02 Jun 2026): Action Circles are not restricted to 3 leaders.
-- Any number of SevaLeaders may lead a circle. The changeleader_count column
-- remains as a running tally; the hard limit trigger is removed.
--
-- Drops:
--   trigger guard_circle_leader_count  on action_circle_members
--   function public.guard_circle_leader_count()
--
-- Idempotent: guarded on pg_proc / pg_trigger existence.
-- =============================================================================

do $$
begin
  -- Drop the trigger first (function cannot be dropped while in use).
  if exists (
    select 1 from pg_trigger
    where tgname = 'guard_circle_leader_count'
      and tgrelid = 'public.action_circle_members'::regclass
  ) then
    drop trigger guard_circle_leader_count on public.action_circle_members;
  end if;

  -- Drop the trigger function.
  if exists (
    select 1 from pg_proc
    where proname = 'guard_circle_leader_count'
      and pronamespace = 'public'::regnamespace
  ) then
    drop function public.guard_circle_leader_count();
  end if;
end $$;
