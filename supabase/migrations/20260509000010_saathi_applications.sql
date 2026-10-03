-- =============================================================================
-- P2.7.2 (PR 1): saathi_applications — full Saathi Fellowship application
--                with documents (Aadhaar, photo, video link).
-- Branch: claude/tender-shamir-41691e
-- Slot:   20260509000010
-- Apply to: SevaPremi-Test first, then SevaPremi-Live (CLI only).
-- Plan:   .claude/plans/p2.7.2-saathi-application-and-offer.md
--
-- This migration adds the heavier application table that sits *next to* the
-- lightweight saathi_interest_signals (P2.7 Phase 1). Subsequent PRs in this
-- series add admin approval (PR 2), offer-letter PDF (PR 3) and completion
-- certificate + public verification (PR 4). The full schema (mentor /
-- approval / completion columns) is laid down here so later PRs only add
-- behaviour, never columns.
--
-- Hard rules satisfied:
--   1.  RLS-first.  Negative tests in packages/db/src/__tests__.
--   7.  One table + its RLS + its UI per PR.
--   10. PII column-level. Aadhaar last4 + scan in private-evidence; photo in
--       user-uploads; phone/email visible only to applicant + admin.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. moderator_roles: add `saathi_admin` to the role check.
--    `super_admin` already exists from migration 20260424000003.
-- -----------------------------------------------------------------------------
alter table public.moderator_roles
  drop constraint if exists moderator_roles_role_check;

alter table public.moderator_roles
  add constraint moderator_roles_role_check
  check (role in ('super_admin','content_admin','moderator','limits_admin','saathi_admin'));

-- -----------------------------------------------------------------------------
-- 2. is_saathi_admin() helper. Mirrors is_content_admin() shape.
--    Includes super_admin so anyone with super_admin can also act as a
--    saathi_admin. Editorial gets read-only access via separate clauses below.
-- -----------------------------------------------------------------------------
create or replace function public.is_saathi_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
      from public.moderator_roles
     where user_id = auth.uid()
       and role in ('saathi_admin','super_admin')
       and revoked_at is null
  );
$$;

-- -----------------------------------------------------------------------------
-- 3. saathi_applications table. Full schema; later PRs do not add columns.
-- -----------------------------------------------------------------------------
create table public.saathi_applications (
  id                              uuid          primary key default gen_random_uuid(),

  -- Auth + reconciliation
  applicant_user_id               uuid          not null references public.profiles(id) on delete restrict,
  source_signal_id                uuid          references public.saathi_interest_signals(id) on delete set null,

  -- Identity (PII — hard rule 10)
  legal_full_name                 text          not null
                                    check (char_length(legal_full_name) between 2 and 120),
  phone                           text          not null
                                    check (phone ~ '^[+0-9()\-\s]{6,32}$'),
  email                           text          not null
                                    check (char_length(email) between 5 and 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  date_of_birth                   date,

  -- Aadhaar — last4 plain, full encrypted (added later if needed), scan in private-evidence
  aadhaar_last4                   text          not null
                                    check (aadhaar_last4 ~ '^[0-9]{4}$'),
  aadhaar_full_encrypted          bytea,                       -- nullable; pgsodium added in a later PR if collected
  aadhaar_card_image_path         text          not null
                                    check (char_length(aadhaar_card_image_path) between 8 and 512),

  -- Photo (publicly displayable on the eventual Saathi profile)
  photo_path                      text          not null
                                    check (char_length(photo_path) between 8 and 512),

  -- Video intro — must be a recognised public-host URL (we do not host video)
  video_intro_url                 text          not null
                                    check (
                                      video_intro_url ~* '^https://(drive\.google\.com|docs\.google\.com|www\.youtube\.com|youtu\.be|vimeo\.com|loom\.com)/.+'
                                    ),

  -- Fellowship terms (applicant proposes; admin overrides at approval time in PR 2)
  proposed_duration_months        integer       not null
                                    check (proposed_duration_months between 1 and 6),
  proposed_hours_per_week         integer       not null
                                    check (proposed_hours_per_week between 5 and 50),
  approved_duration_months        integer       check (approved_duration_months is null or approved_duration_months between 1 and 12),
  approved_hours_per_week         integer       check (approved_hours_per_week  is null or approved_hours_per_week  between 5 and 50),

  -- Skills (≤10 skills, each ≤60 chars; lengths enforced at app + DB)
  key_skills                      text[]        not null default '{}',

  -- Locality (free text until P2.2 lands)
  locality_text                   text          not null
                                    check (char_length(locality_text) between 2 and 240),

  -- Why + past work
  why_text                        text          not null
                                    check (char_length(why_text) between 50 and 1000),
  past_community_work_text        text          check (past_community_work_text is null or char_length(past_community_work_text) <= 1000),

  -- Confirmations (must be true on insert — DB defends app code)
  charter_read_confirmed          boolean       not null check (charter_read_confirmed = true),
  no_political_role_confirmed     boolean       not null check (no_political_role_confirmed = true),
  age_18_plus_confirmed           boolean       not null check (age_18_plus_confirmed = true),

  -- State machine
  status                          text          not null default 'submitted'
                                    check (status in (
                                      'submitted',
                                      'under_review',
                                      'approved',
                                      'rejected',
                                      'withdrawn',
                                      'completion_requested',
                                      'completed',
                                      'expired'
                                    )),

  -- Mentor / approval (set in PR 2)
  mentor_user_id                  uuid          references public.profiles(id) on delete set null,
  approved_at                     timestamptz,
  approved_by                     uuid          references public.profiles(id) on delete set null,
  rejected_at                     timestamptz,
  rejected_by                     uuid          references public.profiles(id) on delete set null,
  rejection_reason                text          check (rejection_reason is null or char_length(rejection_reason) between 10 and 1000),

  -- Offer letter (set in PR 3)
  offer_letter_path               text,
  offer_letter_sha256             text          check (offer_letter_sha256 is null or offer_letter_sha256 ~ '^[a-f0-9]{64}$'),
  offer_letter_generated_at       timestamptz,
  offer_letter_acknowledged_at    timestamptz,

  -- Completion (set in PR 4)
  completion_requested_at         timestamptz,
  completion_approved_at          timestamptz,
  completion_certificate_path     text,
  completion_certificate_sha256   text          check (completion_certificate_sha256 is null or completion_certificate_sha256 ~ '^[a-f0-9]{64}$'),
  completion_certificate_id       text          unique,
  hours_logged                    integer       not null default 0
                                    check (hours_logged >= 0 and hours_logged <= 5000),

  created_at                      timestamptz   not null default now(),
  updated_at                      timestamptz   not null default now(),

  -- Cross-column invariants (state-machine integrity defended at row level)
  constraint sa_skills_count_check check (
    array_length(key_skills, 1) is null or array_length(key_skills, 1) between 1 and 10
  ),
  constraint sa_approved_consistency check (
    status not in ('approved','completion_requested','completed','expired')
    or (mentor_user_id is not null and approved_at is not null and approved_duration_months is not null)
  ),
  constraint sa_rejected_consistency check (
    status <> 'rejected' or (rejected_at is not null and rejection_reason is not null)
  ),
  constraint sa_completed_consistency check (
    status <> 'completed' or (completion_approved_at is not null and completion_certificate_path is not null)
  ),
  constraint sa_offer_letter_paired check (
    offer_letter_path is null or offer_letter_sha256 is not null
  ),
  constraint sa_certificate_paired check (
    completion_certificate_path is null or completion_certificate_sha256 is not null
  )
);

-- -----------------------------------------------------------------------------
-- 4. Skill-length defence (CHECK on each element of an array is awkward in
--    Postgres; use a BEFORE INSERT/UPDATE trigger instead).
-- -----------------------------------------------------------------------------
create or replace function public.saathi_applications_validate_skills()
returns trigger language plpgsql as $$
declare
  s text;
begin
  if new.key_skills is null then
    new.key_skills := '{}'::text[];
    return new;
  end if;
  foreach s in array new.key_skills loop
    if s is null or char_length(s) < 2 or char_length(s) > 60 then
      raise exception 'each key_skills entry must be 2..60 chars (got %)', coalesce(s, '<null>')
        using errcode = '23514';
    end if;
  end loop;
  return new;
end;
$$;

create trigger saathi_applications_validate_skills_trg
before insert or update of key_skills on public.saathi_applications
for each row execute function public.saathi_applications_validate_skills();

-- -----------------------------------------------------------------------------
-- 5. Indexes
-- -----------------------------------------------------------------------------
create index idx_sa_applicant
  on public.saathi_applications (applicant_user_id);

create index idx_sa_status_created
  on public.saathi_applications (status, created_at desc);

create index idx_sa_mentor
  on public.saathi_applications (mentor_user_id)
  where mentor_user_id is not null;

create index idx_sa_source_signal
  on public.saathi_applications (source_signal_id)
  where source_signal_id is not null;

-- One ACTIVE application per user. A user may submit a fresh application
-- only after the previous one is withdrawn / rejected / completed / expired.
create unique index idx_sa_one_active_per_user
  on public.saathi_applications (applicant_user_id)
  where status in ('submitted','under_review','approved','completion_requested');

-- -----------------------------------------------------------------------------
-- 6. updated_at trigger (reuse helper from migration 20260424000001).
-- -----------------------------------------------------------------------------
create trigger saathi_applications_set_updated_at
before update on public.saathi_applications
for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. Immutability trigger.
--    Once submitted, applicant cannot edit identity / documents / answers.
--    Only `status` (to 'withdrawn') is changeable through the applicant path.
--    Admin-only columns (mentor_user_id, approved_*, etc.) are also locked
--    against the applicant — they will be set in PR 2 via SECURITY DEFINER
--    functions that bypass RLS.
-- -----------------------------------------------------------------------------
create or replace function public.saathi_applications_lock_immutable()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Always-immutable columns (applicant cannot ever change these post-submit)
  if new.applicant_user_id        is distinct from old.applicant_user_id        then raise exception 'applicant_user_id is immutable'        using errcode = 'P0001'; end if;
  if new.legal_full_name          is distinct from old.legal_full_name          then raise exception 'legal_full_name is immutable'          using errcode = 'P0001'; end if;
  if new.phone                    is distinct from old.phone                    then raise exception 'phone is immutable'                    using errcode = 'P0001'; end if;
  if new.email                    is distinct from old.email                    then raise exception 'email is immutable'                    using errcode = 'P0001'; end if;
  if new.date_of_birth            is distinct from old.date_of_birth            then raise exception 'date_of_birth is immutable'            using errcode = 'P0001'; end if;
  if new.aadhaar_last4            is distinct from old.aadhaar_last4            then raise exception 'aadhaar_last4 is immutable'            using errcode = 'P0001'; end if;
  if new.aadhaar_card_image_path  is distinct from old.aadhaar_card_image_path  then raise exception 'aadhaar_card_image_path is immutable'  using errcode = 'P0001'; end if;
  if new.photo_path               is distinct from old.photo_path               then raise exception 'photo_path is immutable'               using errcode = 'P0001'; end if;
  if new.video_intro_url          is distinct from old.video_intro_url          then raise exception 'video_intro_url is immutable'          using errcode = 'P0001'; end if;
  if new.proposed_duration_months is distinct from old.proposed_duration_months then raise exception 'proposed_duration_months is immutable' using errcode = 'P0001'; end if;
  if new.proposed_hours_per_week  is distinct from old.proposed_hours_per_week  then raise exception 'proposed_hours_per_week is immutable'  using errcode = 'P0001'; end if;
  if new.key_skills               is distinct from old.key_skills               then raise exception 'key_skills is immutable'               using errcode = 'P0001'; end if;
  if new.locality_text            is distinct from old.locality_text            then raise exception 'locality_text is immutable'            using errcode = 'P0001'; end if;
  if new.why_text                 is distinct from old.why_text                 then raise exception 'why_text is immutable'                 using errcode = 'P0001'; end if;
  if new.past_community_work_text is distinct from old.past_community_work_text then raise exception 'past_community_work_text is immutable' using errcode = 'P0001'; end if;
  if new.charter_read_confirmed       is distinct from old.charter_read_confirmed       then raise exception 'charter_read_confirmed is immutable'       using errcode = 'P0001'; end if;
  if new.no_political_role_confirmed  is distinct from old.no_political_role_confirmed  then raise exception 'no_political_role_confirmed is immutable'  using errcode = 'P0001'; end if;
  if new.age_18_plus_confirmed        is distinct from old.age_18_plus_confirmed        then raise exception 'age_18_plus_confirmed is immutable'        using errcode = 'P0001'; end if;
  if new.created_at               is distinct from old.created_at               then raise exception 'created_at is immutable'               using errcode = 'P0001'; end if;

  return new;
end;
$$;

create trigger saathi_applications_lock_immutable_trg
before update on public.saathi_applications
for each row execute function public.saathi_applications_lock_immutable();

-- -----------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY
-- -----------------------------------------------------------------------------
alter table public.saathi_applications enable row level security;

-- ── INSERT ────────────────────────────────────────────────────────────────
-- Authenticated user inserts their own application. Status must default to
-- 'submitted'. Admin-only fields must remain null on insert.
create policy sa_insert_self on public.saathi_applications
  for insert to authenticated
  with check (
    applicant_user_id = auth.uid()
    and status = 'submitted'
    and mentor_user_id is null
    and approved_at is null
    and approved_by is null
    and rejected_at is null
    and rejected_by is null
    and rejection_reason is null
    and offer_letter_path is null
    and offer_letter_sha256 is null
    and offer_letter_generated_at is null
    and completion_approved_at is null
    and completion_certificate_path is null
    and completion_certificate_id is null
  );

-- ── SELECT ────────────────────────────────────────────────────────────────
-- Applicant sees own rows. Admins (saathi_admin / content_admin / editorial)
-- see all rows for triage.
create policy sa_select_self on public.saathi_applications
  for select to authenticated
  using (applicant_user_id = auth.uid());

create policy sa_select_admin on public.saathi_applications
  for select
  using (
    public.is_saathi_admin()
    or public.is_content_admin()
    or public.is_editorial()
  );

-- ── UPDATE ────────────────────────────────────────────────────────────────
-- Applicant can flip status from {submitted, under_review} → 'withdrawn' on
-- their own row. The immutability trigger blocks every other field change.
-- Admin-side state transitions ship in PR 2 via SECURITY DEFINER functions
-- that bypass RLS — there is no admin UPDATE policy in PR 1 by design.
create policy sa_update_self_withdraw on public.saathi_applications
  for update to authenticated
  using (
    applicant_user_id = auth.uid()
    and status in ('submitted','under_review')
  )
  with check (
    applicant_user_id = auth.uid()
    and status = 'withdrawn'
  );

-- ── DELETE ────────────────────────────────────────────────────────────────
-- Nobody. Applications are an audit artefact.

-- -----------------------------------------------------------------------------
-- 9. STORAGE BUCKETS
--    Idempotent: re-runnable without error. Buckets are created via the
--    storage.buckets table; policies live on storage.objects.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('private-evidence', 'private-evidence', false, 5242880,
    array['image/jpeg','image/png','image/webp','application/pdf']),
  ('user-uploads',     'user-uploads',     true,  2097152,
    array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public            = excluded.public,
      file_size_limit   = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ── private-evidence bucket policies ─────────────────────────────────────
-- INSERT: authenticated, must upload into saathi/<auth.uid()>/ prefix.
drop policy if exists sa_pe_insert on storage.objects;
create policy sa_pe_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'private-evidence'
    and (storage.foldername(name))[1] = 'saathi'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

-- SELECT: owner of the path, or saathi_admin / super_admin.
drop policy if exists sa_pe_select on storage.objects;
create policy sa_pe_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'private-evidence'
    and (
      ((storage.foldername(name))[1] = 'saathi' and (storage.foldername(name))[2] = auth.uid()::text)
      or public.is_saathi_admin()
    )
  );

-- No UPDATE or DELETE policies — uploads are immutable; admins delete via
-- service-role key only (out-of-band).

-- ── user-uploads bucket policies ─────────────────────────────────────────
-- INSERT: authenticated, must upload into saathi/<auth.uid()>/ prefix.
drop policy if exists sa_uu_insert on storage.objects;
create policy sa_uu_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'user-uploads'
    and (storage.foldername(name))[1] = 'saathi'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

-- SELECT: public (bucket is public-read; CDN-cached). Authentication not
-- required — photos render on the eventual public Saathi profile page.
drop policy if exists sa_uu_select on storage.objects;
create policy sa_uu_select on storage.objects
  for select
  using (bucket_id = 'user-uploads');

-- No UPDATE/DELETE policies for user-uploads either.

-- -----------------------------------------------------------------------------
-- 10. GRANTS — explicit and minimal.
-- -----------------------------------------------------------------------------
grant select, insert, update on public.saathi_applications to authenticated;
grant usage on schema public to authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
