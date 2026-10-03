-- =============================================================================
-- P3.5 · Governance · platform_roles write grant
-- Branch: feat/p3.5-role-manager
-- Apply to: SevaPremi-Test AND SevaPremi-Live
--
-- The Super-Admin Role & Access Manager UI writes to platform_roles through the
-- authed client. RLS already gates INSERT/UPDATE to is_super_admin() (see
-- 20260523000003_v2_c2_authority.sql), but the table only ever received
-- GRANT SELECT (20260528000001). Without a table-level INSERT/UPDATE grant the
-- write fails with "permission denied" even for a super_admin — RLS is the gate,
-- the grant is the door. This adds the door; RLS stays the lock.
--
-- No schema change, no new policy. revoke = set revoked_at (no DELETE grant).
-- =============================================================================

grant insert, update on public.platform_roles to authenticated;
