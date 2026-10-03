-- find_similar_posts: pg_trgm similarity search used by the create-problem
-- server action to surface potential duplicates before publish.
-- Runs as STABLE + SECURITY DEFINER so it reads through RLS safely.

create or replace function public.find_similar_posts(
  p_title       text,
  p_locality_id uuid    default null,
  p_category    text    default null,
  p_threshold   float   default 0.6,
  p_limit       int     default 5
)
returns table (
  post_id uuid,
  slug    text,
  title   text,
  score   float
)
language sql stable security definer set search_path = public as $$
  select
    pi.post_id,
    p.slug,
    pi.title,
    similarity(pi.title, p_title)::float as score
  from post_i18n pi
  join posts p  on p.id  = pi.post_id
  join problem_details pd on pd.post_id = pi.post_id
  where similarity(pi.title, p_title) >= p_threshold
    and (p_category    is null or pd.category   = p_category)
    and (p_locality_id is null or p.locality_id = p_locality_id)
    and p.created_at >= now() - interval '90 days'
    and p.moderation_status != 'removed'
    and p.visibility = 'public'
  order by score desc
  limit p_limit;
$$;

grant execute on function public.find_similar_posts to authenticated, anon;
