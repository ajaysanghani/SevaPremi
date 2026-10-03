-- =============================================================================
-- P2.7.2 (PR 2): saathi_applications state-machine functions for admins.
-- Branch: claude/tender-shamir-41691e
-- Slot:   20260509000020
-- Apply to: SevaPremi-Test first, then SevaPremi-Live (CLI only).
-- Plan:   .claude/plans/p2.7.2-saathi-application-and-offer.md (PR 2)
--
-- Adds three SECURITY DEFINER transition functions:
--   - saathi_app_start_review(app_id)          submitted    → under_review
--   - saathi_app_approve(app_id, ...)          under_review → approved
--   - saathi_app_reject(app_id, reason)        submitted/   → rejected
--                                              under_review
--
-- Each function:
--   1. Authenticates the caller (must be a saathi_admin or super_admin /
--      content_admin — content_admin retained for editorial overrides).
--   2. Validates the current status allows the requested transition.
--   3. Updates the row (bypassing RLS as definer; immutability trigger still
--      runs but only locks user-supplied columns, not admin ones).
--   4. Inserts an audit_log row.
--
-- The functions are EXECUTE-granted to `authenticated` because the
-- role-check happens inside; non-admin callers raise 42501.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. saathi_app_start_review — submitted → under_review
-- -----------------------------------------------------------------------------
create or replace function public.saathi_app_start_review(p_app_id uuid)
returns public.saathi_applications
language plpgsql security definer set search_path = public as $$
declare
  v_caller uuid := auth.uid();
  v_app    public.saathi_applications;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not (public.is_saathi_admin() or public.is_content_admin() or public.is_editorial()) then
    raise exception 'caller is not a saathi admin' using errcode = '42501';
  end if;

  update public.saathi_applications
     set status = 'under_review'
   where id = p_app_id
     and status = 'submitted'
  returning * into v_app;

  if not found then
    raise exception 'application % not found or not in submitted state', p_app_id
      using errcode = 'P0001';
  end if;

  insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
  values (
    'saathi_application',
    p_app_id,
    'saathi_app_review_started',
    v_caller,
    '{}'::jsonb
  );

  return v_app;
end;
$$;

grant execute on function public.saathi_app_start_review(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 2. saathi_app_approve — under_review → approved (caller becomes mentor)
--
-- Approver = mentor by design (single-mentor model — see plan §RBAC).
-- approved_duration_months may extend beyond proposed_duration_months
-- (range 1..12; the table CHECK enforces the upper bound).
-- -----------------------------------------------------------------------------
create or replace function public.saathi_app_approve(
  p_app_id                  uuid,
  p_approved_duration_months integer,
  p_approved_hours_per_week  integer
)
returns public.saathi_applications
language plpgsql security definer set search_path = public as $$
declare
  v_caller uuid := auth.uid();
  v_app    public.saathi_applications;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not (public.is_saathi_admin() or public.is_content_admin()) then
    raise exception 'caller is not a saathi admin' using errcode = '42501';
  end if;

  if p_approved_duration_months is null
     or p_approved_duration_months < 1
     or p_approved_duration_months > 12 then
    raise exception 'approved_duration_months must be 1..12' using errcode = '23514';
  end if;
  if p_approved_hours_per_week is null
     or p_approved_hours_per_week < 5
     or p_approved_hours_per_week > 50 then
    raise exception 'approved_hours_per_week must be 5..50' using errcode = '23514';
  end if;

  update public.saathi_applications
     set status                   = 'approved',
         mentor_user_id           = v_caller,
         approved_at              = now(),
         approved_by              = v_caller,
         approved_duration_months = p_approved_duration_months,
         approved_hours_per_week  = p_approved_hours_per_week
   where id = p_app_id
     and status = 'under_review'
  returning * into v_app;

  if not found then
    raise exception 'application % not found or not in under_review state', p_app_id
      using errcode = 'P0001';
  end if;

  insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
  values (
    'saathi_application',
    p_app_id,
    'saathi_app_approved',
    v_caller,
    jsonb_build_object(
      'mentor_user_id',           v_caller,
      'approved_duration_months', p_approved_duration_months,
      'approved_hours_per_week',  p_approved_hours_per_week
    )
  );

  return v_app;
end;
$$;

grant execute on function public.saathi_app_approve(uuid, integer, integer) to authenticated;

-- -----------------------------------------------------------------------------
-- 3. saathi_app_reject — submitted/under_review → rejected
-- -----------------------------------------------------------------------------
create or replace function public.saathi_app_reject(
  p_app_id uuid,
  p_reason text
)
returns public.saathi_applications
language plpgsql security definer set search_path = public as $$
declare
  v_caller uuid := auth.uid();
  v_app    public.saathi_applications;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not (public.is_saathi_admin() or public.is_content_admin()) then
    raise exception 'caller is not a saathi admin' using errcode = '42501';
  end if;
  if p_reason is null or char_length(p_reason) < 10 or char_length(p_reason) > 1000 then
    raise exception 'rejection reason must be 10..1000 chars' using errcode = '23514';
  end if;

  update public.saathi_applications
     set status            = 'rejected',
         rejected_at       = now(),
         rejected_by       = v_caller,
         rejection_reason  = p_reason
   where id = p_app_id
     and status in ('submitted', 'under_review')
  returning * into v_app;

  if not found then
    raise exception 'application % not found or already terminal', p_app_id
      using errcode = 'P0001';
  end if;

  insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
  values (
    'saathi_application',
    p_app_id,
    'saathi_app_rejected',
    v_caller,
    jsonb_build_object('reason_length', char_length(p_reason))
  );

  return v_app;
end;
$$;

grant execute on function public.saathi_app_reject(uuid, text) to authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
