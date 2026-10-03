-- =============================================================================
-- P3.0 · Identity & Roles · Council scaffold
-- Branch: p3.0/identity-roles
-- Apply to: SevaPremi-Test AND SevaPremi-Live
--
-- [fwd] — schema + RLS only; no UI until P3.5 Governance.
-- These tables unblock P3.5 without requiring a schema change then.
--
-- Tables:
--   governance_bodies  — the 4 scopes of SevaPremi councils
--   council_seats      — term-bound seat assignment per body
-- =============================================================================

-- ---------------------------------------------------------------------------
-- governance_bodies
--   Represents the four tiers of SevaPremi governance councils.
--   Entries are operator-seeded (super_admin); not user-created.
-- ---------------------------------------------------------------------------
create table if not exists public.governance_bodies (
  id         uuid primary key default gen_random_uuid(),
  slug       text unique not null,
  name       text not null,
  scope      text not null
             check (scope in ('state','india','nri','global')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_governance_bodies_updated_at on public.governance_bodies;
create trigger set_governance_bodies_updated_at
  before update on public.governance_bodies
  for each row execute function public.set_updated_at();

alter table public.governance_bodies enable row level security;

-- Governance body list is public (displayed on governance page)
drop policy if exists "governance_bodies_select" on public.governance_bodies;
create policy "governance_bodies_select" on public.governance_bodies
  for select using (true);

-- Only super_admin can create or modify governance bodies
drop policy if exists "governance_bodies_insert" on public.governance_bodies;
create policy "governance_bodies_insert" on public.governance_bodies
  for insert with check (public.is_super_admin());

drop policy if exists "governance_bodies_update" on public.governance_bodies;
create policy "governance_bodies_update" on public.governance_bodies
  for update using (public.is_super_admin());

-- No DELETE policy — governance bodies are permanent records

-- ---------------------------------------------------------------------------
-- council_seats
--   Term-bound seat assignment. Past members stay queryable.
--   Revocation = set seat_ended_at, not DELETE.
-- ---------------------------------------------------------------------------
create table if not exists public.council_seats (
  id                 uuid primary key default gen_random_uuid(),
  governance_body_id uuid not null references public.governance_bodies(id),
  user_id            uuid not null references public.profiles(id),
  role               text not null
                     check (role in ('chair','co_chair','secretary','member','observer')),
  seat_started_at    timestamptz not null default now(),
  seat_ended_at      timestamptz,  -- null = active term
  appointed_by       uuid references public.profiles(id),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists council_seats_body_active_idx
  on public.council_seats (governance_body_id, seat_started_at desc)
  where seat_ended_at is null;

create index if not exists council_seats_user_idx
  on public.council_seats (user_id);

drop trigger if exists set_council_seats_updated_at on public.council_seats;
create trigger set_council_seats_updated_at
  before update on public.council_seats
  for each row execute function public.set_updated_at();

alter table public.council_seats enable row level security;

-- All seats (past and present) are publicly readable — governance transparency
drop policy if exists "council_seats_select" on public.council_seats;
create policy "council_seats_select" on public.council_seats
  for select using (true);

-- Only super_admin can seat members
drop policy if exists "council_seats_insert" on public.council_seats;
create policy "council_seats_insert" on public.council_seats
  for insert with check (public.is_super_admin());

-- Only super_admin can update (e.g., set seat_ended_at on departure)
drop policy if exists "council_seats_update" on public.council_seats;
create policy "council_seats_update" on public.council_seats
  for update using (public.is_super_admin());

-- No DELETE policy — append-only; revoke via seat_ended_at

-- ---------------------------------------------------------------------------
-- GRANTS
-- ---------------------------------------------------------------------------
grant select                   on public.governance_bodies to anon, authenticated;
grant insert, update           on public.governance_bodies to authenticated;

grant select                   on public.council_seats to anon, authenticated;
grant insert, update           on public.council_seats to authenticated;
