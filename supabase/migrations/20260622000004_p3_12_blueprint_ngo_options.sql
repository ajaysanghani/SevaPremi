-- =============================================================================
-- P3.12 Slice 4 — blueprint_ngo_options (NGO designation per blueprint)
-- ADR 014 Decisions A + D. Additive new table → ADR 014 freeze waiver.
--
-- Each row = one verified NGO the blueprint designer has approved as a possible
-- revenue-split recipient. At checkout (Slice 6) the buyer picks one from this
-- list; the platform default (hardcoded) is the fallback when none is chosen.
--
-- Split-percentage semantics: the chosen NGO receives `listing.ngo_pct`% of the
-- sale price (ADR Decision D). Changing which NGOs are eligible does NOT change
-- the pct; that lives on blueprint_listings.
--
-- entity_stakeholders credit: when the designer adds an NGO option the Server
-- Action also inserts a (entity_type='content', relation='supporter') row in
-- entity_stakeholders, surfacing the NGO relationship in the platform graph.
-- Removal cascades by deleting both rows from the action layer.
--
-- INSERT RLS enforces two DB-level invariants:
--   1. Caller is the blueprint's content.author_id.
--   2. Target stakeholder is verified + kind='ngo' (not 'corporate', 'rwa', etc.).
-- This closes the vector of adding an unverified or wrong-kind stakeholder.
-- =============================================================================

begin;

create table if not exists public.blueprint_ngo_options (
  blueprint_content_id  uuid        not null
                          references public.content (id) on delete cascade,
  stakeholder_id        uuid        not null
                          references public.stakeholders (id) on delete cascade,
  added_by              uuid        not null
                          references public.profiles (id),
  added_at              timestamptz not null default now(),
  primary key (blueprint_content_id, stakeholder_id)
);

create index if not exists blueprint_ngo_options_content_idx
  on public.blueprint_ngo_options (blueprint_content_id);

create index if not exists blueprint_ngo_options_stakeholder_idx
  on public.blueprint_ngo_options (stakeholder_id);

alter table public.blueprint_ngo_options enable row level security;

-- SELECT: publicly visible when the parent blueprint is visible (auth_can_see
-- checks visibility + moderation_state, consistent with entity_stakeholders).
create policy "blueprint_ngo_options_select" on public.blueprint_ngo_options
  for select using (
    public.auth_can_see('content', blueprint_content_id)
  );

-- INSERT: author only; stakeholder must be a verified, non-deleted NGO.
-- This is the "NGO designation gate" — keeps non-NGO or unverified orgs out.
create policy "blueprint_ngo_options_insert" on public.blueprint_ngo_options
  for insert with check (
    added_by = auth.uid()
    and exists (
      select 1 from public.content c
      where c.id = blueprint_content_id and c.author_id = auth.uid()
    )
    and exists (
      select 1 from public.stakeholders s
      where s.id = stakeholder_id
        and s.kind = 'ngo'
        and s.verified = true
        and s.deleted_at is null
    )
  );

-- DELETE: author or moderator (no client UPDATE path; add/remove is the flow).
create policy "blueprint_ngo_options_delete" on public.blueprint_ngo_options
  for delete using (
    added_by = auth.uid()
    or public.can_moderate()
  );

-- Grants
-- blueprint_ngo_options: publicly readable (NGO names shown in buyer picker);
-- authenticated authors can add/remove their own designations (RLS enforces).
grant select on public.blueprint_ngo_options to anon, authenticated;
grant insert, delete on public.blueprint_ngo_options to authenticated;

commit;
