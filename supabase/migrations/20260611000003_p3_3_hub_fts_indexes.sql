-- =============================================================================
-- P3.3 · Hub groundwork (3/5) · FTS columns + hub indexes (ADR 009 · D6 + D7)
--
-- search_tsv: GENERATED ALWAYS … STORED, 'simple' config (no stemming — content
-- is multilingual-aware per foundations/search.md + content-traits §1) + a GIN
-- index, on every unit/taxonomy table that lacked it. `content` already has it
-- (verified — NOT duplicated here). Generated columns: no backfill, no rewrite.
--
-- NOTE 1: the config literal is cast 'simple'::regconfig — the bare literal binds
-- the STABLE to_tsvector(text,text) overload and a generated column then fails
-- with "generation expression is not immutable" (42P17). The cast forces the
-- IMMUTABLE to_tsvector(regconfig,text) overload.
--
-- NOTE 2: array_to_string(anyarray,text) is STABLE (polymorphic — conservatively
-- non-immutable), so it cannot appear in a generated column either. For the two
-- alias[] columns (tags, localities) it is wrapped in array_to_string_immutable()
-- below — for text[] the operation is genuinely deterministic, so declaring the
-- wrapper IMMUTABLE is correct, and it keeps full 'simple' lowercasing/parsing of
-- aliases (better matching than array_to_tsvector, which is case-sensitive).
--
-- D7 indexes: profiles(primary_locality_id), stakeholder_branches(locality_id),
-- stakeholders(locality_id). entity_tags already covers 'local_circle' (verified
-- in migration 1, step 5).
-- Freeze waiver: ADR 009. TEST first; Live via GitHub Actions workflow_dispatch.
-- =============================================================================

-- Deterministic text[] join — safe to declare IMMUTABLE (textout is immutable),
-- so it is usable inside the generated search_tsv columns below.
create or replace function public.array_to_string_immutable(arr text[], sep text)
  returns text
  language sql
  immutable
  parallel safe
  set search_path = ''
  as $$ select array_to_string(arr, sep) $$;

-- ---------------------------------------------------------------------------
-- D6 · search_tsv (title/name = weight A; description = weight B)
-- ---------------------------------------------------------------------------

-- missions (name + description_md)
alter table public.missions
  add column if not exists search_tsv tsvector
  generated always as (
    setweight(to_tsvector('simple'::regconfig, coalesce(name, '')), 'A') ||
    setweight(to_tsvector('simple'::regconfig, coalesce(description_md, '')), 'B')
  ) stored;
create index if not exists missions_search_tsv_idx
  on public.missions using gin (search_tsv);

-- action_circles (name + description_md)
alter table public.action_circles
  add column if not exists search_tsv tsvector
  generated always as (
    setweight(to_tsvector('simple'::regconfig, coalesce(name, '')), 'A') ||
    setweight(to_tsvector('simple'::regconfig, coalesce(description_md, '')), 'B')
  ) stored;
create index if not exists action_circles_search_tsv_idx
  on public.action_circles using gin (search_tsv);

-- events (title + description_md)
alter table public.events
  add column if not exists search_tsv tsvector
  generated always as (
    setweight(to_tsvector('simple'::regconfig, coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple'::regconfig, coalesce(description_md, '')), 'B')
  ) stored;
create index if not exists events_search_tsv_idx
  on public.events using gin (search_tsv);

-- stakeholders (name + description)
alter table public.stakeholders
  add column if not exists search_tsv tsvector
  generated always as (
    setweight(to_tsvector('simple'::regconfig, coalesce(name, '')), 'A') ||
    setweight(to_tsvector('simple'::regconfig, coalesce(description, '')), 'B')
  ) stored;
create index if not exists stakeholders_search_tsv_idx
  on public.stakeholders using gin (search_tsv);

-- tags (canonical_tag + aliases[]) — array flattened for FTS
alter table public.tags
  add column if not exists search_tsv tsvector
  generated always as (
    setweight(to_tsvector('simple'::regconfig, coalesce(canonical_tag, '')), 'A') ||
    setweight(to_tsvector('simple'::regconfig, coalesce(public.array_to_string_immutable(aliases, ' '), '')), 'B')
  ) stored;
create index if not exists tags_search_tsv_idx
  on public.tags using gin (search_tsv);

-- localities (name + aliases[])
alter table public.localities
  add column if not exists search_tsv tsvector
  generated always as (
    setweight(to_tsvector('simple'::regconfig, coalesce(name, '')), 'A') ||
    setweight(to_tsvector('simple'::regconfig, coalesce(public.array_to_string_immutable(aliases, ' '), '')), 'B')
  ) stored;
create index if not exists localities_search_tsv_idx
  on public.localities using gin (search_tsv);

-- categories (label)
alter table public.categories
  add column if not exists search_tsv tsvector
  generated always as (
    setweight(to_tsvector('simple'::regconfig, coalesce(label, '')), 'A')
  ) stored;
create index if not exists categories_search_tsv_idx
  on public.categories using gin (search_tsv);

-- ---------------------------------------------------------------------------
-- D7 · hub-query supporting indexes
-- ---------------------------------------------------------------------------
create index if not exists profiles_primary_locality_idx
  on public.profiles (primary_locality_id);

create index if not exists stakeholder_branches_locality_idx
  on public.stakeholder_branches (locality_id);

create index if not exists stakeholders_locality_idx
  on public.stakeholders (locality_id);
