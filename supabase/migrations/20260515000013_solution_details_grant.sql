-- Missing GRANT for solution_details (oversight in 20260512000010).
-- Every other public-readable table in the posts cluster has this grant;
-- without it the anon role can't join solution_details at all, which makes
-- the homepage Template carousel always empty for anonymous visitors.

grant select on public.solution_details to anon, authenticated;
