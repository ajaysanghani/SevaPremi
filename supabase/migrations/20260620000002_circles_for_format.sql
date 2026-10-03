-- P3.11 · Slice 2 — near→far discovery for a circle format.
-- Returns the active chapters (local_circles) of one format, sorted near→far
-- from an optional viewer point, with each chapter's next upcoming session and
-- its State / District (resolved from the locality's ancestry path of slugs) so
-- the UI gets filter facets for free.
--
-- security invoker: relies on the public-read RLS already on local_circles,
-- local_circle_meetups and localities (same posture as resolve_locality()).

create or replace function public.circles_for_format(
  p_format_id     uuid,
  p_lat           float8 default null,
  p_lng           float8 default null,
  p_state_slug    text   default null,
  p_district_slug text   default null,
  p_radius_m      int    default null,
  p_limit         int    default 200
)
returns table (
  circle_id          uuid,
  slug               text,
  name               text,
  description_md     text,
  member_count       int,
  locality_id        uuid,
  locality_name      text,
  locality_layer     text,
  state_slug         text,
  state_name         text,
  district_slug      text,
  district_name      text,
  distance_m         float8,
  next_session_at    timestamptz,
  next_session_title text
)
language sql
stable
parallel safe
security invoker
as $$
  with viewer as (
    select case
      when p_lat is not null and p_lng is not null
      then st_makepoint(p_lng, p_lat)::geography
    end as g
  )
  select
    lc.id,
    lc.slug,
    lc.name,
    lc.description_md,
    lc.member_count,
    l.id,
    l.name,
    l.layer,
    st.slug,
    st.name,
    di.slug,
    di.name,
    case
      when v.g is not null and l.center is not null
      then st_distance(l.center::geography, v.g)
    end as distance_m,
    ns.scheduled_at,
    ns.title
  from public.local_circles lc
  join public.localities l on l.id = lc.locality_id
  cross join viewer v
  left join lateral (
    select s.slug, s.name
    from public.localities s
    where s.layer = 'state' and s.slug = any(l.path)
    limit 1
  ) st on true
  left join lateral (
    select d.slug, d.name
    from public.localities d
    where d.layer = 'district' and d.slug = any(l.path)
    limit 1
  ) di on true
  left join lateral (
    select m.scheduled_at, m.title
    from public.local_circle_meetups m
    where m.circle_id = lc.id
      and m.status = 'scheduled'
      and m.scheduled_at >= now()
    order by m.scheduled_at asc
    limit 1
  ) ns on true
  where lc.format_id = p_format_id
    and lc.is_active = true
    and (p_state_slug is null or l.path @> array[p_state_slug])
    and (p_district_slug is null or l.path @> array[p_district_slug])
    and (
      p_radius_m is null
      or v.g is null
      or (l.center is not null and st_dwithin(l.center::geography, v.g, p_radius_m))
    )
  order by
    case
      when v.g is not null and l.center is not null
      then st_distance(l.center::geography, v.g)
    end asc nulls last,
    lc.member_count desc
  limit greatest(coalesce(p_limit, 200), 1);
$$;

grant execute on function public.circles_for_format(
  uuid, float8, float8, text, text, int, int
) to anon, authenticated;
