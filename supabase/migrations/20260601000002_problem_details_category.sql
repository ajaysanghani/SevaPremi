-- =============================================================================
-- P3.0 · Restore problem_details.category (cosmetic: real category, not "Other")
-- Apply to: SevaPremi-Test AND SevaPremi-Live
--
-- v2 moved problem category onto content.category_id (FK → categories, a richer
-- 3-level hierarchy). But `categories` is not anon-readable, so public problem
-- pages can't surface it and fall back to "Other". Re-adding the denormalised
-- text column on problem_details (which IS anon-readable, same RLS as the
-- problem) lets the cards/detail show the real category now. The content.
-- category_id hierarchy remains the future-proper model (separate enhancement).
--
-- Idempotent (add column if not exists). No RLS change (problem_details RLS
-- already gates read/write by parent content visibility).
-- =============================================================================

alter table public.problem_details
  add column if not exists category text;
