-- =============================================================================
-- P3.13 Slice 4 — action_circle_count maintenance trigger (Blueprint → Action Circle)
-- Freeze waiver: ADR 015 (docs/adr/015-solution-marketplace-freeze-waiver.md).
--
-- Keeps solution_blueprint_details.action_circle_count (added in Slice 0) in sync
-- with the number of PUBLIC, non-deleted action_circles anchored to that blueprint
-- (action_circles.anchor_solution_id). Public-only because the count feeds the public
-- "used by N circles" social proof — it must match what an anon viewer can see and
-- not leak the existence-count of invite-only circles. Fires on insert / delete /
-- and updates of anchor_solution_id, deleted_at, or visibility. SECURITY DEFINER: the
-- circle creator usually isn't the blueprint author, so the count update must bypass
-- RLS. Recompute (not ±1) so it's drift-proof. A one-time backfill seeds existing counts (top-level
-- UPDATE → this migration is registered in check-migration-safety KNOWN_DESTRUCTIVE,
-- routing the Live deploy through the human gate). No new tables/columns.
-- TEST only — Live applied via GitHub Actions workflow_dispatch.
-- =============================================================================

begin;

create or replace function public.sync_blueprint_action_circle_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  affected uuid[];
  bp uuid;
begin
  affected := array_remove(
    array[
      case when tg_op in ('UPDATE', 'DELETE') then old.anchor_solution_id end,
      case when tg_op in ('INSERT', 'UPDATE') then new.anchor_solution_id end
    ]::uuid[],
    null
  );
  foreach bp in array affected loop
    update public.solution_blueprint_details
      set action_circle_count = (
        select count(*) from public.action_circles ac
        where ac.anchor_solution_id = bp
          and ac.deleted_at is null
          and ac.visibility = 'public'
      )
    where content_id = bp;
  end loop;
  return null;
end;
$$;

drop trigger if exists sync_blueprint_action_circle_count on public.action_circles;
create trigger sync_blueprint_action_circle_count
  after insert or delete or update of anchor_solution_id, deleted_at, visibility
  on public.action_circles
  for each row execute function public.sync_blueprint_action_circle_count();

-- Backfill existing blueprints' counts. No table alias on the target, so the
-- migration-safety classifier correctly flags this top-level UPDATE (backfill) →
-- the Live deploy routes through the human gate (registered in KNOWN_DESTRUCTIVE).
update public.solution_blueprint_details
  set action_circle_count = (
    select count(*) from public.action_circles ac
    where ac.anchor_solution_id = public.solution_blueprint_details.content_id
      and ac.deleted_at is null
      and ac.visibility = 'public'
  );

commit;
