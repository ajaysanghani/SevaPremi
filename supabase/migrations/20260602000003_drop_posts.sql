-- =============================================================================
-- P3.0 Step 1 · Drop legacy `posts` / `post_i18n` / `post_media` tables
--
-- Context:
--   The v2 content cutover (20260523000005) introduced `content` as the
--   canonical table. `posts` was P1 and never received user rows on Live
--   (confirmed 31 May 2026 — posts=0). The v2 C4 migration dropped the P1
--   sidecars (problem_details keyed to post_id etc.); remaining posts rows
--   are therefore orphaned stubs with no sidecar data.
--
--   All app reads have been migrated to `content`:
--     - get-public-problems.ts          ✅ content
--     - problems/[slug]/page.tsx         ✅ content
--     - problems/new/actions.ts          ✅ content
--     - solutions / inspiration / stories ✅ content
--     - stakeholders/actions.ts          ✅ content (fixed 02 Jun 2026)
--     - archive/v1 deleted               ✅
--
-- Safety:
--   - posts = 0 rows on both Test and Live (confirmed via seed manifest).
--   - post_i18n and post_media cascade from posts.
--   - Idempotent: IF EXISTS guards each DROP.
--
-- ⚠️  DESTRUCTIVE — auto-dispatch to Live is suppressed by the migration
--     safety classifier. Requires a human-approved workflow_dispatch.
--     Take a Supabase PITR snapshot before applying to Live.
-- =============================================================================

drop table if exists public.post_media  cascade;
drop table if exists public.post_i18n   cascade;
drop table if exists public.posts       cascade;
