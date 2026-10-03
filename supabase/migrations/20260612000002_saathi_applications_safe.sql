-- =============================================================================
-- DB audit follow-up (12 Jun 2026): saathi_applications_safe view
--
-- Creates saathi_applications_safe with security_invoker = true, wrapping PII
-- columns in redact_*() functions from 20260523000001_v2_c0_extensions.sql.
-- aadhaar_full_encrypted is omitted from the column allowlist entirely.
--
-- Closes hard rule 10 violation identified in audit-2026-06-db.md §P1.1.
-- Admin/editorial reads should come through this view; raw table access
-- requires an explicit justification (e.g. a SECURITY DEFINER reveal action
-- gated to saathi_admin for document verification).
--
-- Grant: authenticated only (applications are never public).
-- Slot:   20260612000002
-- =============================================================================

create or replace view public.saathi_applications_safe
with (security_invoker = true) as
select
  id,
  applicant_user_id,
  source_signal_id,
  legal_full_name,
  public.redact_phone(phone)                 as phone,
  public.redact_email(email)                 as email,
  public.redact_dob(date_of_birth)           as date_of_birth,
  public.redact_aadhaar_last4(aadhaar_last4) as aadhaar_last4,
  -- aadhaar_full_encrypted intentionally omitted (column allowlist, not just redaction)
  aadhaar_card_image_path,
  photo_path,
  video_intro_url,
  proposed_duration_months,
  proposed_hours_per_week,
  approved_duration_months,
  approved_hours_per_week,
  key_skills,
  locality_text,
  why_text,
  past_community_work_text,
  charter_read_confirmed,
  no_political_role_confirmed,
  age_18_plus_confirmed,
  status,
  mentor_user_id,
  approved_at,
  approved_by,
  rejected_at,
  rejected_by,
  rejection_reason,
  offer_letter_path,
  offer_letter_sha256,
  offer_letter_generated_at,
  offer_letter_acknowledged_at,
  completion_requested_at,
  completion_approved_at,
  completion_certificate_path,
  completion_certificate_sha256,
  completion_certificate_id,
  hours_logged,
  created_at,
  updated_at
from public.saathi_applications;

comment on view public.saathi_applications_safe is
  'DB-audit follow-up (12 Jun 2026): PII-safe projection of saathi_applications. '
  'phone/email/date_of_birth/aadhaar_last4 are masked via redact_*() functions. '
  'aadhaar_full_encrypted is intentionally omitted (column allowlist). '
  'security_invoker=true inherits the underlying owner-and-admin RLS. '
  'Admin and editorial surfaces must read through this view; raw table access '
  'requires explicit justification (e.g. a SECURITY DEFINER reveal action).';

grant select on public.saathi_applications_safe to authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
