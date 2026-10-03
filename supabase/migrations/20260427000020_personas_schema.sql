-- P1.7.1 — Persona picker + 60-second tour
-- Adds: profiles.personas[], profiles.primary_locality_id, profiles.tour_completed_at
-- The three new columns inherit the existing RLS (owner UPDATE, public SELECT) — no new policies needed.

alter table public.profiles
  add column personas text[] not null default '{}',
  add column primary_locality_id uuid references public.localities(id) on delete set null,
  add column tour_completed_at timestamptz;

-- Guard: every element of personas must be one of the 10 canonical persona keys.
alter table public.profiles
  add constraint profiles_personas_valid_keys check (
    personas <@ array[
      'citizen',
      'activist',
      'connector',
      'changeleader',
      'expert',
      'stakeholder_rep',
      'donor',
      'inspiration_curator',
      'researcher',
      'beneficiary'
    ]::text[]
  );

-- Index to allow querying by persona (e.g. matching engine: "find all experts").
create index profiles_personas_gin on public.profiles using gin(personas);
