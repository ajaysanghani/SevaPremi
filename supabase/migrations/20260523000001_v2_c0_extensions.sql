-- =============================================================================
-- v2 Schema-Freeze Cutover · Cluster 0 · Extensions & global objects
-- Branch: db-v2/cutover
-- Slot:   20260523000001
-- HR7 waiver: this is the v2 clean-slate cutover; waiver approved 22 May 2026
--   and recorded in docs/runbook.md. HR1 (RLS-first) and HR10 (PII) hold.
--
-- Creates: pgcrypto, pg_trgm, postgis, pgvector, pgsodium, pg_cron, citext
-- New helper fns: auth_can_see, redact_phone, redact_aadhaar_last4,
--                 redact_dob, redact_full_address, redact_pan_last4,
--                 coarsen_geo, set_updated_at (ensure idempotent)
-- Existing fns (carried forward, idempotent): handle_new_user, is_super_admin,
--   is_content_admin, is_editorial, is_saathi_admin, is_verifier,
--   is_verifier_for_category, get_user_tier, flag_weight, resolve_threshold,
--   can_moderate, find_similar_posts
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Extensions
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";
create extension if not exists "postgis";
create extension if not exists "vector";       -- pgvector
create extension if not exists "pgsodium";
create extension if not exists "pg_cron";
create extension if not exists "citext";

-- ---------------------------------------------------------------------------
-- 2. profiles — add v2 columns missing from P1 schema
--
-- is_public: controls whether profile is discoverable by other users.
-- Defaults to true (civic-engagement platform; users expect public presence).
-- Used by auth_can_see('profile', …) and profiles_i18n RLS policy (C1).
-- Must be added before C1 runs since RLS policy bodies are validated at
-- policy-creation time (unlike plpgsql function bodies).
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists is_public boolean not null default true;

-- ---------------------------------------------------------------------------
-- 3. set_updated_at trigger function (idempotent carry-forward)
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. auth_can_see(entity_type text, entity_id uuid) → boolean
--
-- Powers polymorphic RLS on all cross-cutting attachment tables.
-- STABLE SECURITY DEFINER: bypasses recursive RLS; result cached per txn.
--
-- Canonical entity_type set (frozen wide — decisions C6 + R2 fix):
--   content | action_circle | local_circle | event | stakeholder | profile |
--   sevashop_listing | SwaVikas_track | SwaVikas_module |
--   yatra | webinar | kendra | compass_corpus_item | micro_grant
--
-- auth_can_see returns true if the calling role is allowed to see the entity.
-- Non-content entity types default to public for anonymous reads (they will
-- tighten as those tables are created on-ship and add per-type arms).
-- auth_can_see uses language plpgsql (not sql) so Postgres defers body
-- validation — the tables it queries (content, action_circles, etc.) are
-- created in later clusters and do not exist yet when C0 runs.
create or replace function public.auth_can_see(
  _entity_type text,
  _entity_id   uuid
)
returns boolean
language plpgsql
stable security definer set search_path = public
as $$
declare
  _result boolean := false;
begin
  case _entity_type

    when 'content' then
      select
        (visibility = 'public' and moderation_state = 'visible' and deleted_at is null)
        or auth.uid() = author_id
        or public.can_moderate()
      into _result
      from public.content
      where id = _entity_id;

    when 'action_circle' then
      select
        visibility = 'public'
        or exists (
          select 1 from public.action_circle_members
          where circle_id = _entity_id and profile_id = auth.uid()
        )
        or public.can_moderate()
      into _result
      from public.action_circles
      where id = _entity_id;

    when 'local_circle' then
      select exists (select 1 from public.local_circles where id = _entity_id)
      into _result;

    when 'event' then
      select
        visibility = 'public'
        or auth.uid() = host_id
        or public.can_moderate()
      into _result
      from public.events
      where id = _entity_id;

    when 'stakeholder' then
      select
        verified = true
        or auth.uid() = created_by
        or public.can_moderate()
      into _result
      from public.stakeholders
      where id = _entity_id;

    when 'profile' then
      select
        is_public = true
        or auth.uid() = id
      into _result
      from public.profiles
      where id = _entity_id;

    -- Forward entity types: public by default (tighten when table ships).
    when 'sevashop_listing',
         'SwaVikas_track',
         'SwaVikas_module',
         'yatra',
         'webinar',
         'kendra',
         'compass_corpus_item',
         'micro_grant' then
      _result := true;

    else
      _result := false;

  end case;

  return coalesce(_result, false);
end;
$$;

comment on function public.auth_can_see(text, uuid) is
  'Polymorphic visibility gate for cross-cutting attachment tables. '
  'STABLE SECURITY DEFINER — result cached per statement; bypasses recursive RLS. '
  'Canonical entity_type set frozen wide (decisions C6). '
  'Forward entity types default public; tighten each CASE arm when the table ships.';

-- ---------------------------------------------------------------------------
-- 5. PII redaction helper functions
--    All IMMUTABLE PARALLEL SAFE (pure string transforms, no DB reads).
-- ---------------------------------------------------------------------------

-- 4a. redact_email (EXISTS in live DB — parameter name must stay "raw")
create or replace function public.redact_email(raw text)
returns text
language sql immutable parallel safe security definer set search_path = public
as $$
  select case
    when raw is null then null
    when position('@' in raw) > 0
      then repeat('*', greatest(1, position('@' in raw) - 1)) || '@...'
    else '***'
  end;
$$;

-- 4b. redact_phone (NEW — closes PII gap for saathi/stakeholder tables)
create or replace function public.redact_phone(phone text)
returns text
language sql immutable parallel safe security definer set search_path = public
as $$
  select case
    when phone is null then null
    when length(phone) >= 4
      then '***' || right(phone, 2)
    else '***'
  end;
$$;

-- 4c. redact_aadhaar_last4 (NEW)
create or replace function public.redact_aadhaar_last4(aadhaar_last4 text)
returns text
language sql immutable parallel safe security definer set search_path = public
as $$
  select case
    when aadhaar_last4 is null then null
    else 'XXXX'
  end;
$$;

-- 4d. redact_dob (NEW — returns year only for editorial reads)
create or replace function public.redact_dob(dob date)
returns text
language sql immutable parallel safe security definer set search_path = public
as $$
  select case
    when dob is null then null
    else extract(year from dob)::text
  end;
$$;

-- 4e. redact_full_address (NEW)
create or replace function public.redact_full_address(addr text)
returns text
language sql immutable parallel safe security definer set search_path = public
as $$
  select case
    when addr is null then null
    else '[address redacted]'
  end;
$$;

-- 4f. redact_pan_last4 (NEW — needed by youth_payouts/partner_payouts)
create or replace function public.redact_pan_last4(pan_last4 text)
returns text
language sql immutable parallel safe security definer set search_path = public
as $$
  select case
    when pan_last4 is null then null
    else 'XXXX'
  end;
$$;

-- ---------------------------------------------------------------------------
-- 6. coarsen_geo(lat numeric, lng numeric) → jsonb {lat, lng}
--
-- Snaps precise coordinates to a ≈ 1 km grid (0.01° ≈ 1.1 km) for public
-- display. Satisfies decisions C7 (precise geo coarsened for public reads).
-- IMMUTABLE PARALLEL SAFE — pure math, no DB reads.
-- ---------------------------------------------------------------------------
create or replace function public.coarsen_geo(lat numeric, lng numeric)
returns jsonb
language sql immutable parallel safe security definer set search_path = public
as $$
  select jsonb_build_object(
    'lat', round(lat::numeric, 2),
    'lng', round(lng::numeric, 2)
  );
$$;

comment on function public.coarsen_geo(numeric, numeric) is
  'Snaps precise lat/lng to a ≈ 1 km grid (0.01°) for public display. '
  'Use in _safe views over endorsements.geo_lat/lng. Decisions C7.';

-- ---------------------------------------------------------------------------
-- 7. Role-check helper functions (v2: platform_roles replaces moderator_roles)
--
-- All use language plpgsql for deferred body validation — platform_roles is
-- created in C2 and does not exist yet when C0 runs. The old 2-param
-- can_moderate(uuid, uuid) is kept intact so P1 RLS policies on the legacy
-- posts table continue to work; can_moderate() (0-param) is a new overload.
-- ---------------------------------------------------------------------------

-- 6a. is_super_admin()
create or replace function public.is_super_admin()
returns boolean
language plpgsql stable security definer set search_path = public
as $$
begin
  return exists (
    select 1 from public.platform_roles
    where user_id = auth.uid()
      and role = 'super_admin'
      and revoked_at is null
  );
end;
$$;

-- 6b. is_content_admin()
create or replace function public.is_content_admin()
returns boolean
language plpgsql stable security definer set search_path = public
as $$
begin
  return exists (
    select 1 from public.platform_roles
    where user_id = auth.uid()
      and role in ('super_admin', 'content_admin')
      and revoked_at is null
  );
end;
$$;

-- 6c. is_editorial()
-- platform_roles has no 'editorial' role; content_admin/super_admin fill that
-- gap. Preserves legacy service-account UUID for backwards compat.
create or replace function public.is_editorial()
returns boolean
language plpgsql stable security definer set search_path = public
as $$
begin
  return auth.uid() = 'e0000000-0000-0000-0000-000000000001'::uuid
    or exists (
      select 1 from public.platform_roles
      where user_id = auth.uid()
        and role in ('super_admin', 'content_admin')
        and revoked_at is null
    );
end;
$$;

-- 6d. is_saathi_admin()
create or replace function public.is_saathi_admin()
returns boolean
language plpgsql stable security definer set search_path = public
as $$
begin
  return exists (
    select 1 from public.platform_roles
    where user_id = auth.uid()
      and role in ('saathi_admin', 'super_admin')
      and revoked_at is null
  );
end;
$$;

-- 6e. is_verifier()
create or replace function public.is_verifier()
returns boolean
language plpgsql stable security definer set search_path = public
as $$
begin
  return exists (
    select 1 from public.platform_roles
    where user_id = auth.uid()
      and role in ('verifier', 'super_admin')
      and revoked_at is null
  );
end;
$$;

-- 6f. is_verifier_for_category(p_category text)
create or replace function public.is_verifier_for_category(p_category text)
returns boolean
language plpgsql stable security definer set search_path = public
as $$
begin
  return exists (
    select 1 from public.platform_roles
    where user_id = auth.uid()
      and role in ('verifier', 'super_admin')
      and revoked_at is null
      and (scope_category is null or scope_category = p_category)
  );
end;
$$;

-- 6g. can_moderate() — 0-param overload.
-- Replaces the 2-param can_moderate(uuid, uuid) semantics for v2 RLS policies.
-- The legacy 2-param version is kept; DO NOT drop it — P1 policies reference it.
-- Returns true if the caller holds any platform-wide moderation role.
create or replace function public.can_moderate()
returns boolean
language plpgsql stable security definer set search_path = public
as $$
begin
  return exists (
    select 1 from public.platform_roles
    where user_id = auth.uid()
      and role in ('super_admin', 'content_admin', 'moderator')
      and revoked_at is null
  );
end;
$$;
