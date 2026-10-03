-- =============================================================================
-- P2.7.2 (PR 4): saathi_applications completion state-machine + public
-- certificate verification.
-- Branch: claude/tender-shamir-41691e
-- Slot:   20260509000040
-- Apply to: SevaPremi-Test first, then SevaPremi-Live (CLI only).
-- Plan:   .claude/plans/p2.7.2-saathi-application-and-offer.md (PR 4)
--
-- Adds:
--   - saathi_app_request_completion(app_id, hours_logged)  approved → completion_requested
--   - saathi_app_approve_completion(app_id)                completion_requested → completed
--   - saathi_app_revert_completion(app_id)                 completion_requested → approved
--   - saathi_app_expire_due()                              cron — flips term-overrun rows to expired
--   - saathi_app_generate_certificate_id()                 helper used at completion
--   - saathi_certificate_view(p_cert_id)                   public verification (anon-readable)
--
-- approve_completion is mentor-only — auth.uid() must equal the row's
-- mentor_user_id. Other admins cannot complete on a mentor's behalf.
--
-- The expire job is wrapped in a do-block so the migration succeeds whether
-- or not pg_cron is enabled. If it isn't, a NOTICE is raised and the cron
-- registration is skipped — schedule manually once pg_cron is enabled.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. saathi_app_generate_certificate_id — short ID with year prefix.
--    Format: SP-<YYYY>-<6 hex chars uppercase>, e.g. SP-2026-A4F2C9.
--    Retries on collision against the UNIQUE index on completion_certificate_id.
-- -----------------------------------------------------------------------------
create or replace function public.saathi_app_generate_certificate_id()
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_year text := to_char(now() at time zone 'utc', 'YYYY');
  v_id   text;
  v_attempts int := 0;
begin
  loop
    v_id := 'SP-' || v_year || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 6));
    perform 1 from public.saathi_applications where completion_certificate_id = v_id;
    if not found then
      return v_id;
    end if;
    v_attempts := v_attempts + 1;
    if v_attempts > 10 then
      raise exception 'could not generate a unique certificate id after 10 tries' using errcode = 'P0001';
    end if;
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. saathi_app_request_completion — applicant flips approved → completion_requested.
-- -----------------------------------------------------------------------------
create or replace function public.saathi_app_request_completion(
  p_app_id        uuid,
  p_hours_logged  integer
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
  if p_hours_logged is null or p_hours_logged < 0 or p_hours_logged > 5000 then
    raise exception 'hours_logged must be 0..5000' using errcode = '23514';
  end if;

  update public.saathi_applications
     set status                  = 'completion_requested',
         completion_requested_at = now(),
         hours_logged            = p_hours_logged
   where id                = p_app_id
     and applicant_user_id = v_caller    -- only the applicant themselves
     and status            = 'approved'
  returning * into v_app;

  if not found then
    raise exception 'application % not found, not yours, or not in approved state', p_app_id
      using errcode = 'P0001';
  end if;

  insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
  values (
    'saathi_application',
    p_app_id,
    'saathi_app_completion_requested',
    v_caller,
    jsonb_build_object('hours_logged', p_hours_logged)
  );

  return v_app;
end;
$$;

grant execute on function public.saathi_app_request_completion(uuid, integer) to authenticated;

-- -----------------------------------------------------------------------------
-- 3. saathi_app_approve_completion — MENTOR ONLY (auth.uid() = mentor_user_id).
-- -----------------------------------------------------------------------------
create or replace function public.saathi_app_approve_completion(p_app_id uuid)
returns public.saathi_applications
language plpgsql security definer set search_path = public as $$
declare
  v_caller uuid := auth.uid();
  v_app    public.saathi_applications;
  v_cert   text;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not (public.is_saathi_admin() or public.is_content_admin()) then
    raise exception 'caller is not a saathi admin' using errcode = '42501';
  end if;

  -- Generate the cert id BEFORE the update so we can persist it atomically.
  v_cert := public.saathi_app_generate_certificate_id();

  update public.saathi_applications
     set status                    = 'completed',
         completion_approved_at    = now(),
         completion_certificate_id = v_cert
   where id              = p_app_id
     and mentor_user_id  = v_caller            -- mentor only
     and status          = 'completion_requested'
  returning * into v_app;

  if not found then
    raise exception 'application % not found, you are not the mentor, or it is not in completion_requested state', p_app_id
      using errcode = 'P0001';
  end if;

  insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
  values (
    'saathi_application',
    p_app_id,
    'saathi_app_completed',
    v_caller,
    jsonb_build_object('certificate_id', v_cert, 'hours_logged', v_app.hours_logged)
  );

  return v_app;
end;
$$;

grant execute on function public.saathi_app_approve_completion(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 4. saathi_app_revert_completion — MENTOR ONLY. completion_requested → approved.
--    Used when the mentor wants the Saathi to do more work before certifying.
-- -----------------------------------------------------------------------------
create or replace function public.saathi_app_revert_completion(p_app_id uuid)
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

  update public.saathi_applications
     set status                  = 'approved',
         completion_requested_at = null
   where id              = p_app_id
     and mentor_user_id  = v_caller
     and status          = 'completion_requested'
  returning * into v_app;

  if not found then
    raise exception 'application % not found, you are not the mentor, or it is not in completion_requested state', p_app_id
      using errcode = 'P0001';
  end if;

  insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
  values (
    'saathi_application',
    p_app_id,
    'saathi_app_completion_reverted',
    v_caller,
    '{}'::jsonb
  );

  return v_app;
end;
$$;

grant execute on function public.saathi_app_revert_completion(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 5. saathi_app_expire_due — cron-callable. No auth check; runs as definer.
--    For each approved or completion_requested row whose
--    (approved_at + approved_duration_months) is in the past, flips status
--    to 'expired'. Idempotent — already-expired rows are not touched.
-- -----------------------------------------------------------------------------
create or replace function public.saathi_app_expire_due()
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_count integer;
begin
  with expired as (
    update public.saathi_applications
       set status = 'expired'
     where status in ('approved', 'completion_requested')
       and approved_at is not null
       and approved_duration_months is not null
       and (approved_at + (approved_duration_months || ' months')::interval) <= now()
    returning id
  )
  select count(*) into v_count from expired;

  if v_count > 0 then
    insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
    select 'saathi_application', id, 'saathi_app_expired', null, '{}'::jsonb
      from public.saathi_applications
     where status = 'expired'
       and updated_at >= now() - interval '1 minute';
  end if;

  return v_count;
end;
$$;

-- Cron should run as the postgres / supabase_admin role (no auth.uid()).
-- Don't grant execute to authenticated — only the cron job and a service-role
-- caller should fire this.

-- -----------------------------------------------------------------------------
-- 6. Schedule the expire cron (gracefully skip if pg_cron is not enabled).
-- -----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    -- Unschedule any prior version (idempotent).
    perform cron.unschedule('saathi_app_expire_due')
      where exists (select 1 from cron.job where jobname = 'saathi_app_expire_due');
    perform cron.schedule(
      'saathi_app_expire_due',
      '0 2 * * *',  -- 02:00 UTC ≈ 07:30 IST
      $cron$ select public.saathi_app_expire_due() $cron$
    );
    raise notice 'saathi_app_expire_due scheduled via pg_cron (02:00 UTC daily)';
  else
    raise notice 'pg_cron is not enabled — schedule saathi_app_expire_due() manually once enabled';
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 7. saathi_certificate_view — PUBLIC verification.
--    Anon + authenticated can call with a certificate id and get a tiny set
--    of read-only fields. Returns 0 rows for unknown / non-completed ids.
--    Does NOT expose phone, email, or anything beyond what the printed cert
--    already shows.
-- -----------------------------------------------------------------------------
create or replace function public.saathi_certificate_view(p_cert_id text)
returns table (
  legal_full_name              text,
  locality_text                text,
  approved_duration_months     integer,
  hours_logged                 integer,
  mentor_name                  text,
  completion_approved_at       timestamptz,
  completion_certificate_sha256 text
)
language sql security definer set search_path = public as $$
  select
    sa.legal_full_name,
    sa.locality_text,
    sa.approved_duration_months,
    sa.hours_logged,
    coalesce(p.username, 'SevaPremi mentor') as mentor_name,
    sa.completion_approved_at,
    sa.completion_certificate_sha256
  from public.saathi_applications sa
  left join public.profiles p on p.id = sa.mentor_user_id
  where sa.completion_certificate_id = p_cert_id
    and sa.status = 'completed'
$$;

grant execute on function public.saathi_certificate_view(text) to anon, authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
