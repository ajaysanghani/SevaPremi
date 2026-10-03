-- supabase: split-statements

create index if not exists posts_problem_top_idx
  on public.posts (verify_count desc, like_count desc, created_at desc)
  where type = 'problem' and visibility = 'public';

create index if not exists posts_solution_template_top_idx
  on public.posts (created_at desc)
  where type = 'solution_template' and visibility = 'public';

create index if not exists solution_details_published_idx
  on public.solution_details (post_id)
  where status = 'published';
