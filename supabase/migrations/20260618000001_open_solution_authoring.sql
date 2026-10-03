-- P3.10 Slice 3 — open Solution-Template authoring to all members, safely.
--
-- Authoring is already permitted at the RLS layer: `content_insert` and
-- `solution_details_insert` only require author ownership (author_id =
-- auth.uid()), with no persona/role gate. The product change (surfacing the
-- author CTA to every signed-in member) lives in the app.
--
-- The one risk in widening the audience: the v2 `solution_details_insert`
-- policy did NOT constrain `workflow_state`, so a crafted insert could set
-- workflow_state='active' and self-publish, bypassing the verifier. The
-- draft→active guard (`guard_solution_workflow_state`) only fires on UPDATE.
--
-- This migration forces every INSERT to be a draft. Promotion to 'active'
-- stays gated by the guard trigger (verifier / editorial only). RLS-only
-- change on an existing table — no schema change.

drop policy if exists "solution_details_insert" on public.solution_details;
create policy "solution_details_insert" on public.solution_details
  for insert
  with check (
    workflow_state = 'draft'
    and exists (
      select 1
        from public.content c
       where c.id = content_id
         and c.author_id = auth.uid()
    )
  );
