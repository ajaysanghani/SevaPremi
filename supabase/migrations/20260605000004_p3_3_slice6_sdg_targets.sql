-- =============================================================================
-- P3.3 · Slice 6 — sdg_targets lookup table
-- Provides human-readable labels for impact_metrics.sdg_target_id (bare uuid FK).
-- Additive only — no changes to existing tables.
-- Freeze waiver: ADR 006 (docs/adr/006-missions-first-class-entity.md).
-- TEST only — Live applied via GitHub Actions workflow_dispatch.
-- =============================================================================

create table if not exists public.sdg_targets (
  id          uuid        primary key,
  code        text        not null unique,  -- e.g. '6.1', '3.4', '12.5'
  goal_no     integer     not null
              check (goal_no between 1 and 17),
  title       text        not null,
  created_at  timestamptz not null default now()
);

create index if not exists sdg_targets_goal_no_idx
  on public.sdg_targets (goal_no);

alter table public.sdg_targets enable row level security;

-- Public read — lookup table; no write path at the app level (editorial via admin client).
create policy "sdg_targets_select" on public.sdg_targets
  for select using (true);

grant select on public.sdg_targets to anon, authenticated;
