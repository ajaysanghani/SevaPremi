-- =============================================================================
-- P3.3 Slice 3: mission_solution_templates UPDATE policy
-- Enables mission owners / editorial to reorder templates (UPDATE position / role).
-- Slice 1 migration only created SELECT / INSERT / DELETE policies; UPDATE was missed.
-- TEST only — Live via GitHub Actions workflow_dispatch.
-- =============================================================================

create policy "mission_solution_templates_update" on public.mission_solution_templates
  for update
  using (
    exists (
      select 1 from public.missions m
      where m.id = mission_id
        and (m.owner_profile_id = auth.uid() or m.created_by = auth.uid())
    )
    or public.can_moderate()
  )
  with check (
    exists (
      select 1 from public.missions m
      where m.id = mission_id
        and (m.owner_profile_id = auth.uid() or m.created_by = auth.uid())
    )
    or public.can_moderate()
  );

grant update on public.mission_solution_templates to authenticated;
