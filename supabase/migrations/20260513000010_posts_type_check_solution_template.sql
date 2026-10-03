-- =============================================================================
-- Extend posts_type_check to include 'solution_template'.
--
-- Originally I added 'solution_template' to POST_TYPES in
-- packages/validators/src/post-enums.ts (PR #57) and created the
-- solution_details extension table (PR #59) — but I forgot to extend the
-- DB-level CHECK constraint on posts.type. Inserts with type='solution_template'
-- get rejected:
--
--   PostgresError: new row for relation "posts" violates check constraint
--     "posts_type_check"
--
-- This blocks the seed (PR #67) AND would block the author form
-- (PR #61 createDraft server action) for real users.
--
-- Same pattern as migration 20260428000010_p2_foundations.sql which added
-- 'inspiration' to the same CHECK.
--
-- Classifier verdict: SAFE (DROP CONSTRAINT IF EXISTS + ADD CONSTRAINT
-- = idempotent recreation pattern).
-- =============================================================================

alter table public.posts drop constraint if exists posts_type_check;

alter table public.posts
  add constraint posts_type_check
  check (type in ('problem', 'solution', 'idea', 'inspiration', 'story', 'solution_template'));

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
