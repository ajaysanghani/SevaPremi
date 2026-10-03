-- =============================================================================
-- P2.7.2 follow-up: saathi_app_reassign_mentor — super_admin override.
-- Branch: saathi/reassign-mentor
-- Slot:   20260509000050
-- Apply to: SevaPremi-Test first, then SevaPremi-Live (CLI only).
--
-- Need: when a mentor leaves SevaPremi mid-fellowship, applications they
-- mentor get stuck — only the original mentor can approve completion. This
-- function lets a super_admin reassign mentor_user_id to another active
-- saathi_admin, audit-logged.
--
-- Adds:
--   - is_super_admin() helper (strict — super_admin only, not saathi_admin)
--   - saathi_app_reassign_mentor(app_id, new_mentor_id)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. is_super_admin — distinct from is_saathi_admin (which includes both).
--    Used as the gate on the reassign function.
-- -----------------------------------------------------------------------------
create or replace function public.is_super_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.moderator_roles
     where user_id = auth.uid()
       and role = 'super_admin'
       and revoked_at is null
  );
$$;

-- -----------------------------------------------------------------------------
-- 2. saathi_app_reassign_mentor
--    Only callable by super_admin. Validates the new mentor has an active
--    saathi_admin or super_admin role. Only runs on approved or
--    completion_requested rows (terminal states cannot be reassigned).
-- -----------------------------------------------------------------------------
create or replace function public.saathi_app_reassign_mentor(
  p_app_id        uuid,
  p_new_mentor_id uuid
)
returns public.saathi_applications
language plpgsql security definer set search_path = public as $$
declare
  v_caller     uuid := auth.uid();
  v_app        public.saathi_applications;
  v_old_mentor uuid;
  v_new_mentor_role_count int;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not public.is_super_admin() then
    raise exception 'only super_admin can reassign mentors' using errcode = '42501';
  end if;
  if p_new_mentor_id is null then
    raise exception 'new_mentor_id required' using errcode = '23502';
  end if;

  -- Validate new mentor has an active mentor-eligible role
  select count(*) into v_new_mentor_role_count
    from public.moderator_roles
   where user_id = p_new_mentor_id
     and role in ('saathi_admin', 'super_admin')
     and revoked_at is null;
  if v_new_mentor_role_count = 0 then
    raise exception 'new mentor % is not an active saathi_admin or super_admin', p_new_mentor_id
      using errcode = 'P0001';
  end if;

  select mentor_user_id into v_old_mentor
    from public.saathi_applications
   where id = p_app_id;

  update public.saathi_applications
     set mentor_user_id = p_new_mentor_id
   where id = p_app_id
     and status in ('approved', 'completion_requested')
  returning * into v_app;

  if not found then
    raise exception 'application % not found or not in a reassignable state (must be approved or completion_requested)', p_app_id
      using errcode = 'P0001';
  end if;

  insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
  values (
    'saathi_application',
    p_app_id,
    'saathi_app_mentor_reassigned',
    v_caller,
    jsonb_build_object('old_mentor_id', v_old_mentor, 'new_mentor_id', p_new_mentor_id)
  );

  return v_app;
end;
$$;

grant execute on function public.saathi_app_reassign_mentor(uuid, uuid) to authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
