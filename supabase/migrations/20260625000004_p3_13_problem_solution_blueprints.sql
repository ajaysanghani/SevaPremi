-- =============================================================================
-- P3.13 Slice 5 — problem_solution_blueprints (Problem ↔ Solution Blueprint mapping)
-- Freeze waiver: ADR 015 (docs/adr/015-solution-marketplace-freeze-waiver.md).
--
-- M:N link between a problem (content type='problem') and a solution_blueprint,
-- modelled on mission_solution_blueprints. Completes the Problem → Blueprint edge of
-- the north-star flow. Additive (new table) + RLS + GRANT — a SAFE migration. Surfaces
-- "Solutions for this problem" on the problem page and "Problems addressed" on the
-- blueprint detail. HR1 (RLS-first) + the v2 grant-coverage rule hold.
-- TEST only — Live applied via GitHub Actions workflow_dispatch.
-- =============================================================================

begin;

create table if not exists public.problem_solution_blueprints (
  problem_content_id    uuid    not null references public.content (id) on delete cascade,
  blueprint_content_id  uuid    not null references public.content (id) on delete cascade,
  role                  text    not null default 'recommended'
                        check (role in ('addresses', 'recommended')),
  position              integer not null default 0,
  added_by              uuid    not null,
  added_at              timestamptz not null default now(),
  primary key (problem_content_id, blueprint_content_id)
);

create index if not exists problem_solution_blueprints_problem_idx
  on public.problem_solution_blueprints (problem_content_id, position);
create index if not exists problem_solution_blueprints_blueprint_idx
  on public.problem_solution_blueprints (blueprint_content_id);

alter table public.problem_solution_blueprints enable row level security;

-- SELECT: visible from EITHER end, so the link shows on the problem page (problem
-- visible) and on the blueprint detail (blueprint visible).
create policy "problem_solution_blueprints_select" on public.problem_solution_blueprints
  for select using (
    public.auth_can_see('content', problem_content_id)
    or public.auth_can_see('content', blueprint_content_id)
  );

-- INSERT: blueprint-side curation only — the BLUEPRINT author decides which problems
-- their blueprint addresses (or editorial). This is the one-directional model (mirrors
-- mission_solution_blueprints, where the mission owner curates) and avoids a consent gap
-- where a problem author could attach to a stranger's public blueprint. added_by is
-- stamped to the actor.
create policy "problem_solution_blueprints_insert" on public.problem_solution_blueprints
  for insert with check (
    auth.uid() is not null
    and (
      (
        added_by = auth.uid()
        and exists (
          select 1 from public.content c
          where c.id = blueprint_content_id
            and c.author_id = auth.uid()
        )
      )
      or public.can_moderate()
    )
  );

-- DELETE: blueprint author or editorial (same curator who can add can remove).
create policy "problem_solution_blueprints_delete" on public.problem_solution_blueprints
  for delete using (
    exists (
      select 1 from public.content c
      where c.id = blueprint_content_id
        and c.author_id = auth.uid()
    )
    or public.can_moderate()
  );

grant select         on public.problem_solution_blueprints to anon, authenticated;
grant insert, delete on public.problem_solution_blueprints to authenticated;

commit;
