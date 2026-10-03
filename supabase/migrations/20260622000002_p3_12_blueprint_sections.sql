-- =============================================================================
-- P3.12 Slice 2 — blueprint_sections (the 7-part Solution Blueprint content model)
-- ADR 014 Decision A + D. Additive (new table) → covered by the ADR 014 freeze waiver.
--
-- One row per (blueprint, section_kind). The 7 parts:
--   problem_dossier · solution_blueprint · playbook · sop · roles · tools · metrics
--
-- Freemium line (ADR 014 Decision D): free preview = problem_dossier +
-- solution_blueprint (is_premium=false); paid unlock = playbook + sop + tools
-- (is_premium=true). Entitlement-based PUBLIC unlock of premium sections lands in
-- Slice 3; until then premium sections are visible only to the author +
-- verifier/editorial. Metrics may also ride impact_metrics; Tools may also ride media.
-- =============================================================================

begin;

create table if not exists public.blueprint_sections (
  id                    uuid primary key default gen_random_uuid(),
  blueprint_content_id  uuid not null references public.content (id) on delete cascade,
  section_kind          text not null check (section_kind in (
                          'problem_dossier', 'solution_blueprint', 'playbook',
                          'sop', 'roles', 'tools', 'metrics'
                        )),
  body_md               text not null default '',
  position              integer not null default 0,
  is_premium            boolean not null default false,
  created_by            uuid,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (blueprint_content_id, section_kind)
);

create index if not exists blueprint_sections_content_idx
  on public.blueprint_sections (blueprint_content_id, position);

create trigger set_blueprint_sections_updated_at
  before update on public.blueprint_sections
  for each row execute function public.set_updated_at();

alter table public.blueprint_sections enable row level security;

-- SELECT: free sections follow the parent blueprint's visibility; premium sections
-- are author + verifier/editorial only (entitlement-based public unlock = Slice 3).
create policy "blueprint_sections_select" on public.blueprint_sections
  for select using (
    (is_premium = false and public.auth_can_see('content', blueprint_content_id))
    or exists (
      select 1 from public.content c
      where c.id = blueprint_content_id
        and (c.author_id = auth.uid() or public.can_moderate())
    )
    or public.is_verifier()
  );

-- INSERT/UPDATE/DELETE: parent-blueprint author or verifier/editorial.
create policy "blueprint_sections_insert" on public.blueprint_sections
  for insert with check (
    exists (
      select 1 from public.content c
      where c.id = blueprint_content_id and c.author_id = auth.uid()
    )
    or public.is_verifier()
    or public.can_moderate()
  );

create policy "blueprint_sections_update" on public.blueprint_sections
  for update using (
    exists (
      select 1 from public.content c
      where c.id = blueprint_content_id and c.author_id = auth.uid()
    )
    or public.is_verifier()
    or public.can_moderate()
  );

create policy "blueprint_sections_delete" on public.blueprint_sections
  for delete using (
    exists (
      select 1 from public.content c
      where c.id = blueprint_content_id and c.author_id = auth.uid()
    )
    or public.is_verifier()
    or public.can_moderate()
  );

grant select on public.blueprint_sections to anon, authenticated;
grant insert, update, delete on public.blueprint_sections to authenticated;

commit;
