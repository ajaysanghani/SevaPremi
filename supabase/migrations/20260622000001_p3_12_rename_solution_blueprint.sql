-- =============================================================================
-- P3.12 Slice 1 — Rename Solution Template → Solution Blueprint (DB)
-- ADR 014 Decision B. Rename-only: NO shape/semantic change.
--
-- Scope:
--   1. content.type value 'solution_template' → 'solution_blueprint'
--      (drop CHECK → migrate data → re-add CHECK). This is the only DB
--      constraint carrying the value — polymorphic accessory rows
--      (entity_tags / media / reactions / endorsements / user_follows) key on
--      entity_type='content', NOT 'solution_template', so they need no change.
--   2. table solution_details → solution_blueprint_details (+ constraints,
--      trigger, policies).
--   3. table mission_solution_templates → mission_solution_blueprints
--      (+ pkey, index, policies).
--   4. column missions.primary_solution_template_id → primary_solution_blueprint_id.
--   5. historical audit_log strings (free-form, no CHECK).
--
-- Reversible: an inverse migration renames back. Grants carry on RENAME but are
-- re-affirmed explicitly (v2 grant-coverage rule).
-- =============================================================================

begin;

-- 1. content.type value -------------------------------------------------------
alter table public.content drop constraint if exists content_type_check;

update public.content
  set type = 'solution_blueprint'
  where type = 'solution_template';

alter table public.content
  add constraint content_type_check check (type in (
    'problem', 'idea', 'solution_blueprint',
    'story', 'inspiration', 'news'
  ));

-- 2. solution_details → solution_blueprint_details ----------------------------
alter table public.solution_details rename to solution_blueprint_details;

alter table public.solution_blueprint_details
  rename constraint solution_details_pkey to solution_blueprint_details_pkey;
alter table public.solution_blueprint_details
  rename constraint solution_details_content_id_fkey
  to solution_blueprint_details_content_id_fkey;
alter table public.solution_blueprint_details
  rename constraint solution_details_inspired_by_content_id_fkey
  to solution_blueprint_details_inspired_by_content_id_fkey;

alter trigger set_solution_details_updated_at
  on public.solution_blueprint_details
  rename to set_solution_blueprint_details_updated_at;

alter policy "solution_details_select"
  on public.solution_blueprint_details rename to "solution_blueprint_details_select";
alter policy "solution_details_insert"
  on public.solution_blueprint_details rename to "solution_blueprint_details_insert";
alter policy "solution_details_update"
  on public.solution_blueprint_details rename to "solution_blueprint_details_update";

-- 3. mission_solution_templates → mission_solution_blueprints -----------------
alter table public.mission_solution_templates rename to mission_solution_blueprints;

alter table public.mission_solution_blueprints
  rename constraint mission_solution_templates_pkey to mission_solution_blueprints_pkey;
alter index public.mission_solution_templates_mission_idx
  rename to mission_solution_blueprints_mission_idx;

alter policy "mission_solution_templates_select"
  on public.mission_solution_blueprints rename to "mission_solution_blueprints_select";
alter policy "mission_solution_templates_insert"
  on public.mission_solution_blueprints rename to "mission_solution_blueprints_insert";
alter policy "mission_solution_templates_update"
  on public.mission_solution_blueprints rename to "mission_solution_blueprints_update";
alter policy "mission_solution_templates_delete"
  on public.mission_solution_blueprints rename to "mission_solution_blueprints_delete";

-- 4. missions.primary_solution_template_id → primary_solution_blueprint_id ----
alter table public.missions
  rename column primary_solution_template_id to primary_solution_blueprint_id;

-- 5. historical audit_log — intentionally NOT migrated.
--    The v2 audit_log (20260523000018_v2_c21_ai_audit.sql) uses `action`
--    (CHECK-constrained to a fixed enum that never included any solution_* value)
--    and `metadata` — not `event`/`payload_jsonb`. No solution-flow rows exist in
--    it (those inserts predate the column rename and never satisfied the action
--    CHECK), so there is nothing to rename. PostHog event-name strings are renamed
--    in app code (track() calls). Left as-is by design.

-- 6. re-affirm grants (RENAME carries grants; explicit per grant-coverage rule)
grant select         on public.solution_blueprint_details  to anon, authenticated;
grant insert, update on public.solution_blueprint_details  to authenticated;
grant select                 on public.mission_solution_blueprints to anon, authenticated;
grant insert, update, delete on public.mission_solution_blueprints to authenticated;

commit;
