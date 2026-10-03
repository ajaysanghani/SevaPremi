-- 10 Jun 2026 IST
--
-- Fix: the v2 c8 cutover (20260523000009) shipped ZERO table grants — a
-- violation of the v2-grants rule (every cutover table needs explicit GRANTs;
-- RLS still gates rows). The gap was invisible until now because the
-- circles<->members policy recursion (fixed in 20260610000007) raised 42P17 at
-- query-REWRITE time, before the executor's ACL check could surface 42501.
-- With recursion fixed, anon/authenticated reads of the c8 satellite tables
-- fail with "permission denied" — e.g. the profile page's "Action Circles"
-- section and the circle detail sub-resources.
--
-- Grants mirror each table's policy surface (no DELETE policies exist -> no
-- DELETE grants; stage_transitions is append-only via service/trigger -> SELECT
-- only). action_circles already has working grants on both envs; re-asserted
-- here for completeness (idempotent).

-- action_circles — select-all (RLS gates), insert/update per policies
grant select on public.action_circles to anon, authenticated;
grant insert, update on public.action_circles to authenticated;

-- action_circle_members — public member lists of public circles; join/leave
grant select on public.action_circle_members to anon, authenticated;
grant insert, update on public.action_circle_members to authenticated;

-- action_circle_problems — read via auth_can_see; members attach problems
grant select on public.action_circle_problems to anon, authenticated;
grant insert on public.action_circle_problems to authenticated;

-- subprojects / milestones / tasks — read via auth_can_see; member writes
grant select on public.subprojects to anon, authenticated;
grant insert, update on public.subprojects to authenticated;

grant select on public.milestones to anon, authenticated;
grant insert, update on public.milestones to authenticated;

grant select on public.tasks to anon, authenticated;
grant insert, update on public.tasks to authenticated;

-- circle_obstacles — read via auth_can_see; reporter writes
grant select on public.circle_obstacles to anon, authenticated;
grant insert, update on public.circle_obstacles to authenticated;

-- impact_metrics — public read; verifier/member writes
grant select on public.impact_metrics to anon, authenticated;
grant insert, update on public.impact_metrics to authenticated;

-- stage_transitions — public read; append-only via service/trigger (no DML grants)
grant select on public.stage_transitions to anon, authenticated;
