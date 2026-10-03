-- =============================================================================
-- P1.5: rename problem_details.status 'closed' → 'archived'
-- Branch: p1/posts-problems
-- Apply to: SevaPremi-Test first, then SevaPremi-Live
-- =============================================================================
-- Plan: .claude/plans/p1.5.1-and-p1.6-roadmap.md (P1.5 UX polish slice)
-- 'archived' better reflects that the problem record is retained for history,
-- not permanently disposed of the way 'closed' implies.

alter table public.problem_details
  drop constraint if exists problem_details_status_check;

update public.problem_details
  set status = 'archived'
  where status = 'closed';

alter table public.problem_details
  add constraint problem_details_status_check
  check (status in ('reported','acknowledged','in_progress','resolved','archived'));
