-- =============================================================================
-- P4.1 · Member-add locality layer widen (ADR 016 follow-through)
--
-- ADR 016 (PR #178) widened localities.layer to the 23-value/4-class LGD
-- taxonomy. The UI-wiring PR (#179) originally offered all 4 classes in the
-- member-facing AddLocalityDialog picker, but "Add a locality" is a MEMBER
-- self-serve flow and localities_insert_member still hard-coded the old
-- 3-value ADR-001 set — a member picking any of the 16 new non-legacy types
-- would pass Zod validation and then get silently rejected by this policy.
--
-- Founder decision: member self-serve stays scoped to `settlement` +
-- `subdivision` class, non-legacy types only — "where people say they live",
-- not official government administrative/local-body units. Those keep
-- requiring LGD-import or editorial curation, extending this policy's
-- original "stops members minting states/countries" intent to districts,
-- blocks, and local bodies too. AddLocalityDialog's picker and the Zod
-- AddLocalityFormSchema were narrowed to match in the same commit — both
-- and this policy now derive conceptually from ONE list
-- (packages/validators/src/location-types.ts MEMBER_INSERTABLE_LOCATION_TYPES)
-- so this can't drift silently again.
--
-- Additive: policy replacement only, no column/table change, grants
-- unchanged (v2-grants rule N/A). TEST first; Live via GitHub Actions
-- workflow_dispatch.
-- =============================================================================

drop policy if exists "localities_insert_member" on public.localities;

create policy "localities_insert_member" on public.localities
  for insert with check (
    auth.uid() is not null
    and created_by = auth.uid()
    and source = 'member'
    and parent_id is not null
    and is_emergent_site = true
    and layer in (
      'metro_city', 'city', 'town', 'village',
      'suburb', 'ward', 'locality', 'hamlet'
    )
  );
