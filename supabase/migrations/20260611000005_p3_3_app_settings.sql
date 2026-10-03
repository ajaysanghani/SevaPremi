-- =============================================================================
-- P3.3 · Hub groundwork (5/5) · app_settings + meter defaults (ADR 009 · D8)
--
-- Structured (jsonb) operational settings read by middleware. Distinct from
-- system_config (scalar text). Public-prefixed keys ('public.%') are readable by
-- anon + authenticated so middleware reads the meter config with no privileged
-- role; all writes are super_admin only.
--
-- Ships the page-metering launch defaults (plan §5.1) with the kill-switch OFF
-- (public.meter.enabled=false). The seed is embedded as INSERT … ON CONFLICT
-- DO NOTHING — the same in-migration idempotent-seed pattern as persona_definitions
-- (20260525000001) — so it lands on Test (auto) and Live (migration push) with no
-- separate seed-runner step. Freeze waiver: ADR 009. HR1 (RLS-first) holds.
-- TEST first; Live via GitHub Actions workflow_dispatch.
-- =============================================================================

create table if not exists public.app_settings (
  key         text  primary key,
  value       jsonb not null,
  updated_by  uuid,
  updated_at  timestamptz not null default now()
);

create trigger set_app_settings_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

comment on table public.app_settings is
  'Structured (jsonb) operational config. Keys prefixed "public." are readable by anon + '
  'authenticated (middleware reads meter config); all writes are super_admin only.';

alter table public.app_settings enable row level security;

-- Read: public-prefixed keys to everyone; super_admin sees all keys.
create policy "app_settings_select_public" on public.app_settings
  for select using (key like 'public.%');

create policy "app_settings_select_admin" on public.app_settings
  for select using (public.is_super_admin());

-- Writes: super_admin only.
create policy "app_settings_insert" on public.app_settings
  for insert with check (public.is_super_admin());

create policy "app_settings_update" on public.app_settings
  for update using (public.is_super_admin());

create policy "app_settings_delete" on public.app_settings
  for delete using (public.is_super_admin());

grant select                 on public.app_settings to anon, authenticated;
grant insert, update, delete on public.app_settings to authenticated;

-- ---------------------------------------------------------------------------
-- Idempotent seed — page-metering launch defaults (plan §5.1). Kill-switch OFF.
-- ---------------------------------------------------------------------------
insert into public.app_settings (key, value) values
  ('public.meter.enabled', 'false'::jsonb),
  ('public.meter.limits', jsonb_build_object(
     'guest',      jsonb_build_object('daily', 10,  'per_class', 3),
     'registered', jsonb_build_object('daily', 20,  'per_class', 5),
     'paid',       jsonb_build_object('daily', 100, 'per_class', null)
   )),
  ('public.meter.page_classes',
     '["hub","profile","content","action","event","directory"]'::jsonb),
  ('public.meter.exempt_paths',
     '["/","/dashboard","/membership","/admin","/login","/signup","/auth","/help","/legal"]'::jsonb)
on conflict (key) do nothing;
