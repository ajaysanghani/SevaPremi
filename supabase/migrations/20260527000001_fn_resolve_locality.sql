-- =============================================================================
-- resolve_locality, resolve_locality_hierarchy, localities_within_radius
--
-- Also relaxes localities.boundary from geography(polygon, 4326) to the
-- untyped geography supertype so MultiPolygon OSM boundaries (states,
-- countries, island groups) can be stored without losing detail.
-- =============================================================================

-- Relax column to accept any geography subtype (polygon + multipolygon).
alter table public.localities
  alter column boundary type geography
  using boundary::geography;

-- ---------------------------------------------------------------------------
-- resolve_locality(lat, lng) → uuid
-- Returns the UUID of the finest locality whose boundary contains the point.
-- Falls back to nearest-center KNN when no boundary covers the point.
-- ---------------------------------------------------------------------------
create or replace function public.resolve_locality(
  p_lat  float8,
  p_lng  float8
)
returns uuid
language sql
stable
parallel safe
security invoker
as $$
  with pt as (
    select st_setsrid(st_makepoint(p_lng, p_lat), 4326) as g
  ),
  -- Finest boundary containing the point (deepest path = most specific layer).
  boundary_hit as (
    select l.id, array_length(l.path, 1) as depth
    from   public.localities l, pt
    where  l.boundary is not null
      and  st_within(pt.g, l.boundary::geometry)
    order  by depth desc
    limit  1
  ),
  -- KNN fallback when no boundary covers the point.
  center_fallback as (
    select l.id
    from   public.localities l, pt
    where  l.center is not null
    order  by l.center::geometry <-> pt.g
    limit  1
  )
  select coalesce(
    (select id from boundary_hit),
    (select id from center_fallback)
  );
$$;

-- ---------------------------------------------------------------------------
-- resolve_locality_hierarchy(lat, lng) → table
-- All locality layers whose boundary contains the point, finest first.
-- Use for breadcrumbs and multi-layer matching (feed personalisation etc.).
-- ---------------------------------------------------------------------------
create or replace function public.resolve_locality_hierarchy(
  p_lat  float8,
  p_lng  float8
)
returns table (
  locality_id  uuid,
  layer        text,
  name         text,
  depth        int
)
language sql
stable
parallel safe
security invoker
as $$
  select
    l.id,
    l.layer,
    l.name,
    array_length(l.path, 1)
  from public.localities l
  where l.boundary is not null
    and st_within(
      st_setsrid(st_makepoint(p_lng, p_lat), 4326),
      l.boundary::geometry
    )
  order by array_length(l.path, 1) desc;
$$;

-- ---------------------------------------------------------------------------
-- localities_within_radius(lat, lng, meters) → setof localities
-- KNN-ordered by center distance. Uses the GIST index on localities.center.
-- ---------------------------------------------------------------------------
create or replace function public.localities_within_radius(
  p_lat    float8,
  p_lng    float8,
  p_meters int
)
returns setof public.localities
language sql
stable
parallel safe
security invoker
as $$
  select l.*
  from public.localities l
  where st_dwithin(
    l.center::geography,
    st_makepoint(p_lng, p_lat)::geography,
    p_meters
  )
  order by l.center::geography <-> st_makepoint(p_lng, p_lat)::geography;
$$;

-- ---------------------------------------------------------------------------
-- Grants: all three functions must be callable by anon + authenticated
-- (v2 grants policy: public-read functions are always granted to both roles).
-- ---------------------------------------------------------------------------
grant execute on function public.resolve_locality(float8, float8)
  to anon, authenticated;

grant execute on function public.resolve_locality_hierarchy(float8, float8)
  to anon, authenticated;

grant execute on function public.localities_within_radius(float8, float8, int)
  to anon, authenticated;
