-- =============================================================================
-- P3.13 Slice 2 — Generalize blueprint_sections (7-value enum → open section tree)
-- Freeze waiver: ADR 015 (docs/adr/015-solution-marketplace-freeze-waiver.md).
--
-- Data-preserving: the closed `section_kind` CHECK becomes an open `section_key`,
-- + a section tree (parent_section_id), a `block_kind` (prose|asset|reference), a
-- `data jsonb`, and a `status`. The 7 existing kinds are mapped onto BLUEPRINT_OUTLINE_V1
-- section_keys IN THIS MIGRATION (the CASE below MUST stay in lockstep with
-- packages/validators LEGACY_KIND_TO_SECTION_KEY — asserted by blueprint-outline.test.ts).
-- A happy-path test asserts every old row maps; RLS is unchanged (policies gate on
-- is_premium + parent content, never section_kind).
-- TEST only — Live applied via GitHub Actions workflow_dispatch.
-- =============================================================================

begin;

alter table public.blueprint_sections
  add column if not exists section_key       text,
  add column if not exists parent_section_id uuid
    references public.blueprint_sections (id) on delete cascade,
  add column if not exists block_kind         text  not null default 'prose',
  add column if not exists data               jsonb not null default '{}'::jsonb,
  add column if not exists status             text  not null default 'complete';

-- Map the 7 legacy section_kinds onto BLUEPRINT_OUTLINE_V1 section_keys.
-- KEEP IN LOCKSTEP with validators LEGACY_KIND_TO_SECTION_KEY.
update public.blueprint_sections
  set section_key = case section_kind
    when 'problem_dossier'    then 'problem-understanding'
    when 'solution_blueprint' then 'solution-design'
    when 'playbook'           then 'playbooks'
    when 'sop'                then 'sops'
    when 'roles'              then 'roles-and-team'
    when 'tools'              then 'toolkits'
    when 'metrics'            then 'impact-metrics'
    else section_kind
  end
  where section_key is null;

-- Existing rows hold markdown bodies → prose blocks; status reflects content presence.
update public.blueprint_sections
  set status = case when coalesce(body_md, '') <> '' then 'complete' else 'needs_input' end;

alter table public.blueprint_sections alter column section_key set not null;

-- Swap uniqueness from (content, section_kind) to (content, section_key).
alter table public.blueprint_sections
  drop constraint if exists blueprint_sections_blueprint_content_id_section_kind_key;
alter table public.blueprint_sections
  add constraint blueprint_sections_blueprint_content_id_section_key_key
  unique (blueprint_content_id, section_key);

-- Drop the closed enum column (also drops its inline CHECK). section_key is now the key.
alter table public.blueprint_sections drop column section_kind;

alter table public.blueprint_sections
  add constraint blueprint_sections_block_kind_check
    check (block_kind in ('prose', 'asset', 'reference'));
alter table public.blueprint_sections
  add constraint blueprint_sections_status_check
    check (status in ('empty', 'needs_input', 'complete'));

create index if not exists blueprint_sections_parent_idx
  on public.blueprint_sections (parent_section_id);

-- Re-affirm grants (ALTER keeps them; explicit per the v2 grant-coverage rule).
grant select on public.blueprint_sections to anon, authenticated;
grant insert, update, delete on public.blueprint_sections to authenticated;

commit;
