-- =============================================================================
-- P3.0 · Identity & Roles · Unit admin helpers and role widening
-- Branch: p3.0/identity-roles
-- Apply to: SevaPremi-Test AND SevaPremi-Live
--
-- 1. Widen platform_roles.role check to allow 'steward' + 'unit_admin_*'
-- 2. Add is_unit_admin(unit_slug) helper
-- 3. Add is_steward() helper
-- 4. GRANT SELECT on platform_roles to authenticated (missing from v2_grants)
-- 5. Widen saathi_applications admin SELECT policy to accept unit_admin_saathi
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Widen platform_roles.role check constraint
--    The inline constraint auto-name in PG is {table}_{col}_check.
-- ---------------------------------------------------------------------------
alter table public.platform_roles
  drop constraint if exists platform_roles_role_check;

alter table public.platform_roles
  add constraint platform_roles_role_check check (
    role in ('super_admin','content_admin','moderator',
             'limits_admin','saathi_admin','verifier','steward')
    or role like 'unit_admin_%'
  );

-- ---------------------------------------------------------------------------
-- 2. is_unit_admin(p_unit_slug)
--    True when the caller holds an active 'unit_admin_<slug>' role,
--    or is a super_admin (cross-unit access).
-- ---------------------------------------------------------------------------
create or replace function public.is_unit_admin(p_unit_slug text)
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return exists (
    select 1 from public.platform_roles
    where user_id    = auth.uid()
      and revoked_at is null
      and (
        role = 'super_admin'
        or role = 'unit_admin_' || p_unit_slug
      )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. is_steward()
--    True when the caller holds an active 'steward' role.
--    Stewards can moderate across units; cannot perform super_admin actions.
-- ---------------------------------------------------------------------------
create or replace function public.is_steward()
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return exists (
    select 1 from public.platform_roles
    where user_id    = auth.uid()
      and role       = 'steward'
      and revoked_at is null
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. GRANT — platform_roles was missing from v2_grants.sql
-- ---------------------------------------------------------------------------
grant select on public.platform_roles to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Widen saathi_applications admin SELECT policy
--    unit_admin_saathi can triage applications alongside saathi_admin.
-- ---------------------------------------------------------------------------
drop policy if exists sa_select_admin on public.saathi_applications;

create policy sa_select_admin on public.saathi_applications
  for select
  using (
    public.is_saathi_admin()
    or public.is_unit_admin('saathi')
    or public.is_content_admin()
    or public.is_editorial()
  );
