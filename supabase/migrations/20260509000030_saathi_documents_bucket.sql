-- =============================================================================
-- P2.7.2 (PR 3): documents storage bucket — generated PDF artefacts.
-- Branch: claude/tender-shamir-41691e
-- Slot:   20260509000030
-- Apply to: SevaPremi-Test first, then SevaPremi-Live (CLI only).
-- Plan:   .claude/plans/p2.7.2-saathi-application-and-offer.md (PR 3)
--
-- Adds the `documents` bucket for generated PDFs (offer letters in PR 3,
-- completion certificates in PR 4) and its RLS. Uploads happen exclusively
-- via the service-role key from a Server Action — applicants never write to
-- this bucket directly. Reads are signed-URL only.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Create the bucket (idempotent).
--    file_size_limit: 5 MB is plenty for a single one-page PDF.
--    allowed_mime_types: PDF only.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 5242880, array['application/pdf'])
on conflict (id) do update
   set public            = excluded.public,
       file_size_limit   = excluded.file_size_limit,
       allowed_mime_types = excluded.allowed_mime_types;

-- -----------------------------------------------------------------------------
-- 2. RLS — readers only.
--    INSERT, UPDATE, DELETE: NONE for `authenticated` callers. The service
--    role bypasses RLS by design and handles every write from the Server
--    Action. We do not even grant insert to admins; documents are
--    server-generated artefacts, not user uploads.
--
--    SELECT: applicant (path-based) OR saathi_admin / super_admin /
--            content_admin via moderator_roles.
--    Path convention: documents/saathi/<application_id>/<filename>.pdf
--    The applicant's user id is NOT in the path — we resolve ownership by
--    joining storage.objects.name → saathi_applications.id at policy time.
-- -----------------------------------------------------------------------------

drop policy if exists sa_docs_select on storage.objects;
create policy sa_docs_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'documents'
    and (
      -- saathi_admin / super_admin / content_admin → read everything in `documents`
      public.is_saathi_admin()
      or public.is_content_admin()
      or public.is_editorial()
      -- otherwise — only the applicant of THIS row.
      or exists (
        select 1
          from public.saathi_applications sa
         where sa.applicant_user_id = auth.uid()
           and (storage.foldername(name))[1] = 'saathi'
           and (storage.foldername(name))[2] = sa.id::text
      )
    )
  );

-- No INSERT/UPDATE/DELETE policies — every write goes through the service
-- role from a Server Action that has just role-checked the caller via the
-- existing SECURITY DEFINER state-machine functions.

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
