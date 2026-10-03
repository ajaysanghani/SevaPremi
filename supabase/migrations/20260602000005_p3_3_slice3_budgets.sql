-- P3.3 Slice 3: add budget tracking to milestones and tasks.
-- subprojects.budget_paise already exists (schema C8 initial migration).
-- No RLS change: existing member-only write policies cover the new column.

alter table public.milestones
  add column if not exists budget_paise bigint;

alter table public.tasks
  add column if not exists budget_paise bigint;
