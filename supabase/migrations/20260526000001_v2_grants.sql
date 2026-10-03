-- =============================================================================
-- v2 Role Grants
-- The v2 clean-slate cutover (20260523) dropped and recreated tables without
-- restoring the GRANT statements that P1 migrations added. This migration
-- re-grants the minimum privileges needed for public routes and authenticated
-- operations across all v2-recreated tables.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Location (v2_c3 dropped localities)
-- ---------------------------------------------------------------------------
grant select                       on public.localities           to anon, authenticated;
grant insert, update               on public.localities           to authenticated;

-- ---------------------------------------------------------------------------
-- Content core (v2_c4 created content, content_i18n; dropped+recreated sidecars)
-- ---------------------------------------------------------------------------
grant select                       on public.content              to anon, authenticated;
grant insert, update               on public.content              to authenticated;

grant select                       on public.content_i18n         to anon, authenticated;
grant insert, update               on public.content_i18n         to authenticated;

grant select                       on public.problem_details      to anon, authenticated;
grant insert, update               on public.problem_details      to authenticated;

grant select                       on public.solution_details     to anon, authenticated;
grant insert, update               on public.solution_details     to authenticated;

grant select                       on public.inspiration_details  to anon, authenticated;
grant insert, update               on public.inspiration_details  to authenticated;

grant select                       on public.idea_details         to anon, authenticated;
grant insert, update               on public.idea_details         to authenticated;

grant select                       on public.story_details        to anon, authenticated;
grant insert, update               on public.story_details        to authenticated;

-- ---------------------------------------------------------------------------
-- Tags (v2_c6 dropped category_meta, created tag_registry + entity_tags)
-- ---------------------------------------------------------------------------
grant select                       on public.tag_registry         to anon, authenticated;
grant insert, update               on public.tag_registry         to authenticated;

grant select                       on public.entity_tags          to anon, authenticated;
grant insert, delete               on public.entity_tags          to authenticated;

-- ---------------------------------------------------------------------------
-- Stakeholders (v2_c7 dropped+recreated stakeholders)
-- ---------------------------------------------------------------------------
grant select                       on public.stakeholders         to anon, authenticated;
grant insert, update               on public.stakeholders         to authenticated;

grant select                       on public.entity_stakeholders  to anon, authenticated;
grant insert, delete               on public.entity_stakeholders  to authenticated;

-- ---------------------------------------------------------------------------
-- Events (v2_c10 dropped+recreated events; renamed events_rsvps → event_rsvps)
-- ---------------------------------------------------------------------------
grant select                       on public.events               to anon, authenticated;
grant insert, update               on public.events               to authenticated;

grant select                       on public.event_rsvps          to authenticated;
grant insert, update, delete       on public.event_rsvps          to authenticated;

-- ---------------------------------------------------------------------------
-- Circles (v2_c8, v2_c9 new tables)
-- ---------------------------------------------------------------------------
grant select                       on public.action_circles       to anon, authenticated;
grant insert, update               on public.action_circles       to authenticated;

grant select                       on public.local_circles        to anon, authenticated;
grant insert, update               on public.local_circles        to authenticated;

-- ---------------------------------------------------------------------------
-- AI / audit (v2_c21 dropped+recreated audit_log, ai_interactions, ai_suggestions)
-- ---------------------------------------------------------------------------
grant select                       on public.audit_log            to authenticated;
grant insert                       on public.audit_log            to authenticated;

grant select                       on public.ai_interactions      to authenticated;
grant insert                       on public.ai_interactions      to authenticated;

grant select                       on public.ai_suggestions       to authenticated;
grant insert, update               on public.ai_suggestions       to authenticated;
