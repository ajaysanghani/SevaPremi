-- =============================================================================
-- v2 Schema-Freeze Cutover · Cluster 3 · Location
-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
--
-- Tables: localities (extended — layer replaces type; full v2 column set),
--         localities_i18n, locality_disambiguations,
--         planning_regions, locality_planning_regions
-- (locality_relations, locality_saturation_metrics: on-ship)
-- =============================================================================

-- HR7 clean-slate: drop P1 localities (used 'type' column; v2 uses 'layer').
-- CASCADE removes FK constraints from still-live P1 tables without dropping them.
drop table if exists public.localities cascade;

-- ---------------------------------------------------------------------------
-- localities (EXTEND existing — adds new columns; renames type→layer)
-- ---------------------------------------------------------------------------
create table if not exists public.localities (
  id                uuid    primary key default gen_random_uuid(),
  slug              text    not null,
  -- layer replaces v1 "type" column
  layer             text    not null
                    check (layer in (
                      'neighbourhood', 'locality', 'area_cluster', 'sub_region',
                      'city', 'district', 'state', 'macro_region', 'country'
                    )),
  parent_id         uuid    references public.localities (id) on delete restrict,
  -- path is trigger-built (denormalised ancestry array of slugs)
  path              text[]  not null default '{}',
  canonical_url_path  text  unique,
  lgd_code          text    unique,
  aliases           text[]  not null default '{}',
  pincodes          text[]  not null default '{}',
  name              text    not null,
  name_local        text,
  -- PostGIS geography columns
  center            geography(point, 4326),
  boundary          geography(polygon, 4326),
  osm_admin_level   smallint,
  archetype         text,
  is_emergent_site  boolean not null default false,
  metadata          jsonb   not null default '{}',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create unique index if not exists localities_parent_slug_idx
  on public.localities (parent_id, slug);

create index if not exists localities_layer_idx
  on public.localities (layer);

create index if not exists localities_center_gist_idx
  on public.localities using gist (center);

create index if not exists localities_boundary_gist_idx
  on public.localities using gist (boundary);

create index if not exists localities_pincodes_gin_idx
  on public.localities using gin (pincodes);

create trigger set_localities_updated_at
  before update on public.localities
  for each row execute function public.set_updated_at();

alter table public.localities enable row level security;

create policy "localities_select" on public.localities
  for select using (true);

create policy "localities_insert" on public.localities
  for insert with check (public.is_editorial());

create policy "localities_update" on public.localities
  for update using (public.is_editorial());

-- No DELETE policy — locality nodes are permanent (redirect on merge).

-- ---------------------------------------------------------------------------
-- localities_i18n
-- ---------------------------------------------------------------------------
create table if not exists public.localities_i18n (
  locality_id   uuid  not null references public.localities (id) on delete cascade,
  locale        text  not null,
  name          text  not null,
  source        text  not null default 'human'
                check (source in ('human', 'machine')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (locality_id, locale)
);

create trigger set_localities_i18n_updated_at
  before update on public.localities_i18n
  for each row execute function public.set_updated_at();

alter table public.localities_i18n enable row level security;

create policy "localities_i18n_select" on public.localities_i18n
  for select using (true);

create policy "localities_i18n_insert" on public.localities_i18n
  for insert with check (public.is_editorial());

create policy "localities_i18n_update" on public.localities_i18n
  for update using (public.is_editorial());

-- ---------------------------------------------------------------------------
-- locality_disambiguations  (ADR 002)
-- ---------------------------------------------------------------------------
create table if not exists public.locality_disambiguations (
  short_slug        text  primary key,
  resolution        text  not null
                    check (resolution in ('redirect', 'disambiguate')),
  canonical_path    text,
  candidates_jsonb  jsonb not null default '[]',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create trigger set_locality_disambiguations_updated_at
  before update on public.locality_disambiguations
  for each row execute function public.set_updated_at();

alter table public.locality_disambiguations enable row level security;

create policy "locality_disambiguations_select" on public.locality_disambiguations
  for select using (true);

create policy "locality_disambiguations_insert" on public.locality_disambiguations
  for insert with check (public.is_editorial() or public.is_super_admin());

create policy "locality_disambiguations_update" on public.locality_disambiguations
  for update using (public.is_editorial() or public.is_super_admin());

-- ---------------------------------------------------------------------------
-- planning_regions  (ADR 005)
-- ---------------------------------------------------------------------------
create table if not exists public.planning_regions (
  id               uuid  primary key default gen_random_uuid(),
  slug             text  not null unique,
  name             text  not null,
  authority        text,
  established_at   date,
  geom             geography(multipolygon, 4326),
  primary_state_id uuid  references public.localities (id) on delete restrict,
  cross_border     boolean not null default false,
  metadata         jsonb   not null default '{}',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists planning_regions_geom_gist_idx
  on public.planning_regions using gist (geom);

create trigger set_planning_regions_updated_at
  before update on public.planning_regions
  for each row execute function public.set_updated_at();

alter table public.planning_regions enable row level security;

create policy "planning_regions_select" on public.planning_regions
  for select using (true);

create policy "planning_regions_insert" on public.planning_regions
  for insert with check (public.is_editorial());

create policy "planning_regions_update" on public.planning_regions
  for update using (public.is_editorial());

-- ---------------------------------------------------------------------------
-- locality_planning_regions  (M:N; ADR 005)
-- ---------------------------------------------------------------------------
create table if not exists public.locality_planning_regions (
  locality_id         uuid  not null references public.localities (id) on delete restrict,
  planning_region_id  uuid  not null references public.planning_regions (id) on delete restrict,
  inclusion           text  not null default 'full'
                      check (inclusion in ('full', 'partial')),
  created_at          timestamptz not null default now(),
  primary key (locality_id, planning_region_id)
);

create index if not exists locality_planning_regions_region_idx
  on public.locality_planning_regions (planning_region_id);

-- No updated_at on join table
alter table public.locality_planning_regions enable row level security;

create policy "locality_planning_regions_select" on public.locality_planning_regions
  for select using (true);

create policy "locality_planning_regions_insert" on public.locality_planning_regions
  for insert with check (public.is_editorial());

create policy "locality_planning_regions_update" on public.locality_planning_regions
  for update using (public.is_editorial());
