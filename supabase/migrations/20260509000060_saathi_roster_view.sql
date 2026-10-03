-- =============================================================================
-- P2.7.2 follow-up: saathi_roster_view — public list of approved + completed
-- Saathis for the /[locale]/saathi roster page.
-- Branch: saathi/public-roster
-- Slot:   20260509000060
-- Apply to: SevaPremi-Test first, then SevaPremi-Live (CLI only).
--
-- Why a SECURITY DEFINER function instead of querying saathi_applications
-- with the service role from the page: the function is a typed, PII-free
-- contract. If someone ever adds a sensitive column to saathi_applications
-- (e.g. a session_token), the function won't accidentally expose it. The
-- caller (anon or authenticated) gets exactly the columns listed below and
-- nothing else.
--
-- Returned columns are deliberately a subset of the row — no phone, no
-- email, no Aadhaar (last4 or scan), no DOB. legal_full_name + locality
-- + photo_path are the same fields the public certificate prints.
-- =============================================================================

create or replace function public.saathi_roster_view()
returns table (
  application_id              uuid,
  legal_full_name             text,
  locality_text               text,
  approved_duration_months    integer,
  approved_hours_per_week     integer,
  hours_logged                integer,
  status                      text,
  mentor_username             text,
  completion_certificate_id   text,
  completion_approved_at      timestamptz,
  approved_at                 timestamptz,
  photo_path                  text
)
language sql security definer set search_path = public as $$
  select
    sa.id                       as application_id,
    sa.legal_full_name,
    sa.locality_text,
    sa.approved_duration_months,
    sa.approved_hours_per_week,
    sa.hours_logged,
    sa.status,
    p.username                  as mentor_username,
    sa.completion_certificate_id,
    sa.completion_approved_at,
    sa.approved_at,
    sa.photo_path
  from public.saathi_applications sa
  left join public.profiles p on p.id = sa.mentor_user_id
  where sa.status in ('approved', 'completion_requested', 'completed')
  order by
    -- Completed first (most recent completion), then completion_requested,
    -- then active approved (most recent approval first).
    case sa.status
      when 'completed'            then 0
      when 'completion_requested' then 1
      when 'approved'             then 2
      else                             3
    end,
    coalesce(sa.completion_approved_at, sa.approved_at) desc nulls last
$$;

grant execute on function public.saathi_roster_view() to anon, authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
