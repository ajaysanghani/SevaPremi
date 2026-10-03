-- =============================================================================
-- P3.3 Slice 0 · FK constraints for Action Circles (C8) PostgREST embeds
-- Apply to: SevaPremi-Test AND SevaPremi-Live
--
-- The v2 C8 migration (20260523000009) created action_circles,
-- action_circle_members, and tasks with bare uuid columns and no foreign
-- keys, so PostgREST cannot embed localities / profiles / content from
-- those tables. Adding the FKs restores those embeds.
--
-- NOT VALID: enforced for new/updated rows; PostgREST detects them for
-- relationship embedding; existing rows are not re-checked.
-- (Run VALIDATE CONSTRAINT later once data is confirmed clean.)
--
-- Decisions recorded (02 Jun 2026):
--   Creator gate: any SevaPremi member can create a circle; they become a
--   SevaLeader (role='leader') on creation. SevaSaathi operate on behalf
--   of other users. Editorial / admin / super-admin may modify content.
--
-- No new tables, no RLS change. ≤3-leader cap already enforced by the
-- guard_circle_leader_count trigger on action_circle_members.
-- Idempotent: every ADD CONSTRAINT is guarded on pg_constraint.
-- =============================================================================

do $$
begin
  -- action_circles.locality_id → localities
  if not exists (
    select 1 from pg_constraint where conname = 'action_circles_locality_id_fkey'
  ) then
    alter table public.action_circles
      add constraint action_circles_locality_id_fkey
      foreign key (locality_id) references public.localities (id) on delete set null not valid;
  end if;

  -- action_circles.created_by → profiles
  if not exists (
    select 1 from pg_constraint where conname = 'action_circles_created_by_fkey'
  ) then
    alter table public.action_circles
      add constraint action_circles_created_by_fkey
      foreign key (created_by) references public.profiles (id) not valid;
  end if;

  -- action_circles.anchor_solution_id → content
  if not exists (
    select 1 from pg_constraint where conname = 'action_circles_anchor_solution_id_fkey'
  ) then
    alter table public.action_circles
      add constraint action_circles_anchor_solution_id_fkey
      foreign key (anchor_solution_id) references public.content (id) on delete set null not valid;
  end if;

  -- action_circle_members.profile_id → profiles
  if not exists (
    select 1 from pg_constraint where conname = 'action_circle_members_profile_id_fkey'
  ) then
    alter table public.action_circle_members
      add constraint action_circle_members_profile_id_fkey
      foreign key (profile_id) references public.profiles (id) on delete cascade not valid;
  end if;

  -- tasks.assignee_profile_id → profiles
  if not exists (
    select 1 from pg_constraint where conname = 'tasks_assignee_profile_id_fkey'
  ) then
    alter table public.tasks
      add constraint tasks_assignee_profile_id_fkey
      foreign key (assignee_profile_id) references public.profiles (id) on delete set null not valid;
  end if;
end $$;
