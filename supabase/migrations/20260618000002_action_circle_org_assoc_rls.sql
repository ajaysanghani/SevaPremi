-- P3.10 Slice 4 — DB-enforce circle-leader authority over org associations.
--
-- The org-association feature is "SevaLeader only", but the existing
-- entity_stakeholders write policies only required `added_by = auth.uid()` AND
-- `auth_can_see(entity_type, entity_id)`. For a PUBLIC action circle,
-- auth_can_see() is true for every authenticated user, so the leader gate lived
-- only in the app — any member could attach/detach orgs via the API directly.
--
-- This backs the gate with RLS: for entity_type='action_circle', writes require
-- circle leadership (is_circle_leader) or moderator. Other entity_types
-- (e.g. 'content') keep their previous behaviour.

drop policy if exists "entity_stakeholders_insert" on public.entity_stakeholders;
create policy "entity_stakeholders_insert" on public.entity_stakeholders
  for insert with check (
    added_by = auth.uid()
    and public.auth_can_see(entity_type, entity_id)
    and (
      entity_type <> 'action_circle'
      or public.is_circle_leader(entity_id)
      or public.can_moderate()
    )
  );

drop policy if exists "entity_stakeholders_delete" on public.entity_stakeholders;
create policy "entity_stakeholders_delete" on public.entity_stakeholders
  for delete using (
    case
      when entity_type = 'action_circle'
        then public.is_circle_leader(entity_id) or public.can_moderate()
      else added_by = auth.uid() or public.can_moderate()
    end
  );
