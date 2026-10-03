-- =============================================================================
-- P4.1 · Location Hierarchy v2 (ADR 016)
-- Widens `localities.layer` to the 23-value/4-class LGD-aligned taxonomy,
-- adds census_code + is_active, makes `path` trigger-maintained (fixes the
-- P3.11 hand-backfill gotcha), and indexes it for descendant queries.
--
-- Additive only: no table dropped, no row recreated, no FK/ID change.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Widen the layer CHECK — superset of the existing 9 values.
-- ---------------------------------------------------------------------------
alter table public.localities
  drop constraint if exists localities_layer_check;

alter table public.localities
  add constraint localities_layer_check
  check (layer in (
    -- administrative (LGD spine)
    'country', 'macro_region', 'state', 'union_territory', 'division',
    'sub_region', 'district', 'subdistrict', 'block',
    -- local_body (governance)
    'municipal_corporation', 'municipality', 'nagar_panchayat', 'gram_panchayat',
    -- settlement (where people say they live)
    'metro_city', 'city', 'town', 'village',
    -- subdivision (inside a settlement)
    'suburb', 'area_cluster', 'ward', 'locality', 'neighbourhood', 'hamlet'
  ));

-- ---------------------------------------------------------------------------
-- 2. New columns.
-- ---------------------------------------------------------------------------
alter table public.localities
  add column if not exists census_code text,
  add column if not exists is_active   boolean not null default true;

create unique index if not exists localities_census_code_idx
  on public.localities (census_code)
  where census_code is not null;

-- ---------------------------------------------------------------------------
-- 3. Path-maintenance trigger.
-- `path` is root-first, includes self (e.g. ['india','maharashtra','mumbai']).
-- ---------------------------------------------------------------------------
create or replace function public.localities_build_path()
returns trigger
language plpgsql
as $$
begin
  if new.parent_id is null then
    new.path := array[new.slug];
  else
    select path || new.slug into new.path
    from public.localities
    where id = new.parent_id;

    if new.path is null then
      raise exception 'localities_build_path: parent_id % not found', new.parent_id;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists localities_path on public.localities;
create trigger localities_path
  before insert or update of parent_id, slug on public.localities
  for each row execute function public.localities_build_path();

-- Subtree re-path: when a node's own path changes (reparent/rename), every
-- descendant's path is stale — rebuild the whole subtree from that node down.
-- Rare, editorial-only; not on the hot insert path.
create or replace function public.localities_repath_subtree()
returns trigger
language plpgsql
as $$
begin
  if old.path is distinct from new.path then
    with recursive subtree as (
      select id, parent_id, slug, new.path as new_path
      from public.localities
      where parent_id = new.id
      union all
      select l.id, l.parent_id, l.slug, subtree.new_path || l.slug
      from public.localities l
      join subtree on l.parent_id = subtree.id
    )
    update public.localities l
    set path = subtree.new_path
    from subtree
    where l.id = subtree.id;
  end if;
  return new;
end;
$$;

drop trigger if exists localities_path_subtree on public.localities;
create trigger localities_path_subtree
  after update of path on public.localities
  for each row execute function public.localities_repath_subtree();

-- ---------------------------------------------------------------------------
-- 4. Backfill sweep — safety net; no-op if P3.11's manual backfill already
-- agrees with the parent chain.
-- ---------------------------------------------------------------------------
with recursive computed as (
  select id, array[slug] as computed_path
  from public.localities
  where parent_id is null
  union all
  select l.id, computed.computed_path || l.slug
  from public.localities l
  join computed on l.parent_id = computed.id
)
update public.localities l
set path = computed.computed_path
from computed
where l.id = computed.id
  and l.path is distinct from computed.computed_path;

-- ---------------------------------------------------------------------------
-- 5. GIN index on path — makes `path @> array[slug]` descendant queries fast.
-- ---------------------------------------------------------------------------
create index if not exists localities_path_gin_idx
  on public.localities using gin (path);

-- ---------------------------------------------------------------------------
-- 6. Re-assert grants (v2 grants rule — every migration touching a table
-- re-asserts its grants).
-- ---------------------------------------------------------------------------
grant select             on public.localities to anon, authenticated;
grant insert, update     on public.localities to authenticated;
