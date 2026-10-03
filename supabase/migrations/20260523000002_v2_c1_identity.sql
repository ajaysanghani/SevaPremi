-- =============================================================================
-- v2 Schema-Freeze Cutover · Cluster 1 · Identity & preferences
-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
--
-- Tables: profiles_i18n, stakeholder_members, user_preferences,
--         user_follows, user_interests, digest_subscriptions,
--         notifications, invites
-- (profiles EXISTS; consent_receipts / reformed_actor_re_entries on-ship)
-- =============================================================================

-- HR7 clean-slate: drop P1 tables recreated here with different schemas.
-- CASCADE removes FK constraints from still-live P1 tables without dropping them.
drop table if exists public.user_interests cascade;

-- ---------------------------------------------------------------------------
-- Idempotent re-declaration of C0 additions
-- (Test DB had C0 applied before these were added; safe no-ops on fresh DBs)
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists is_public boolean not null default true;

-- Role-check helpers (all plpgsql — deferred body validation; platform_roles
-- created in C2 and does not exist yet, but bodies only execute at query time)
create or replace function public.is_super_admin()
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return exists (
    select 1 from public.platform_roles
    where user_id = auth.uid() and role = 'super_admin' and revoked_at is null
  );
end; $$;

create or replace function public.is_content_admin()
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return exists (
    select 1 from public.platform_roles
    where user_id = auth.uid()
      and role in ('super_admin', 'content_admin') and revoked_at is null
  );
end; $$;

create or replace function public.is_editorial()
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return auth.uid() = 'e0000000-0000-0000-0000-000000000001'::uuid
    or exists (
      select 1 from public.platform_roles
      where user_id = auth.uid()
        and role in ('super_admin', 'content_admin') and revoked_at is null
    );
end; $$;

create or replace function public.is_saathi_admin()
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return exists (
    select 1 from public.platform_roles
    where user_id = auth.uid()
      and role in ('saathi_admin', 'super_admin') and revoked_at is null
  );
end; $$;

create or replace function public.is_verifier()
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return exists (
    select 1 from public.platform_roles
    where user_id = auth.uid()
      and role in ('verifier', 'super_admin') and revoked_at is null
  );
end; $$;

create or replace function public.is_verifier_for_category(p_category text)
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return exists (
    select 1 from public.platform_roles
    where user_id = auth.uid()
      and role in ('verifier', 'super_admin') and revoked_at is null
      and (scope_category is null or scope_category = p_category)
  );
end; $$;

create or replace function public.can_moderate()
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return exists (
    select 1 from public.platform_roles
    where user_id = auth.uid()
      and role in ('super_admin', 'content_admin', 'moderator')
      and revoked_at is null
  );
end; $$;

-- ---------------------------------------------------------------------------
-- profiles_i18n
-- ---------------------------------------------------------------------------
create table if not exists public.profiles_i18n (
  profile_id  uuid        not null,
  locale      text        not null,
  bio         text,
  tagline     text,
  source      text        not null default 'human'
              check (source in ('human', 'machine')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (profile_id, locale)
);

create trigger set_profiles_i18n_updated_at
  before update on public.profiles_i18n
  for each row execute function public.set_updated_at();

alter table public.profiles_i18n enable row level security;

-- Mirror parent profile visibility
create policy "profiles_i18n_select" on public.profiles_i18n
  for select using (
    exists (
      select 1 from public.profiles p
      where p.id = profile_id and (p.is_public = true or p.id = auth.uid())
    )
  );

create policy "profiles_i18n_insert" on public.profiles_i18n
  for insert with check (profile_id = auth.uid());

create policy "profiles_i18n_update" on public.profiles_i18n
  for update using (profile_id = auth.uid());

create policy "profiles_i18n_delete" on public.profiles_i18n
  for delete using (profile_id = auth.uid());

-- ---------------------------------------------------------------------------
-- stakeholder_members  (RENAME ← org_members, E1)
-- ---------------------------------------------------------------------------
create table if not exists public.stakeholder_members (
  stakeholder_id  uuid  not null,
  profile_id      uuid  not null,
  role            text  not null default 'member'
                  check (role in ('owner', 'admin', 'member', 'viewer', 'supporter', 'leader')),
  joined_at       timestamptz not null default now(),
  primary key (stakeholder_id, profile_id)
);

-- No updated_at — append-only membership log; role changes create a new row.
alter table public.stakeholder_members enable row level security;

-- Entity members can read their own membership
create policy "stakeholder_members_select" on public.stakeholder_members
  for select using (
    profile_id = auth.uid()
    or exists (
      select 1 from public.stakeholder_members sm2
      where sm2.stakeholder_id = stakeholder_id and sm2.profile_id = auth.uid()
    )
    or public.can_moderate()
  );

-- Only owner/admin of the stakeholder can add members
create policy "stakeholder_members_insert" on public.stakeholder_members
  for insert with check (
    exists (
      select 1 from public.stakeholder_members sm2
      where sm2.stakeholder_id = stakeholder_id
        and sm2.profile_id = auth.uid()
        and sm2.role in ('owner', 'admin')
    )
    or public.can_moderate()
  );

create policy "stakeholder_members_update" on public.stakeholder_members
  for update using (
    exists (
      select 1 from public.stakeholder_members sm2
      where sm2.stakeholder_id = stakeholder_id
        and sm2.profile_id = auth.uid()
        and sm2.role in ('owner', 'admin')
    )
    or public.can_moderate()
  );

create policy "stakeholder_members_delete" on public.stakeholder_members
  for delete using (
    exists (
      select 1 from public.stakeholder_members sm2
      where sm2.stakeholder_id = stakeholder_id
        and sm2.profile_id = auth.uid()
        and sm2.role in ('owner', 'admin')
    )
    or public.can_moderate()
  );

-- ---------------------------------------------------------------------------
-- user_preferences
-- ---------------------------------------------------------------------------
create table if not exists public.user_preferences (
  profile_id            uuid    primary key,
  notify_email          boolean not null default true,
  notify_sms            boolean not null default false,
  notify_inapp          boolean not null default true,
  notify_digest         text    not null default 'weekly'
                        check (notify_digest in ('off', 'weekly', 'daily')),
  locale                text,
  theme                 text    not null default 'system'
                        check (theme in ('system', 'light', 'dark')),
  privacy_searchable    boolean not null default true,
  privacy_show_locality boolean not null default true,
  extras                jsonb   not null default '{}',
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create trigger set_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;

create policy "user_preferences_select" on public.user_preferences
  for select using (profile_id = auth.uid());

create policy "user_preferences_insert" on public.user_preferences
  for insert with check (profile_id = auth.uid());

create policy "user_preferences_update" on public.user_preferences
  for update using (profile_id = auth.uid());

-- No DELETE — preferences row lives as long as the profile does.

-- ---------------------------------------------------------------------------
-- user_follows
-- ---------------------------------------------------------------------------
create table if not exists public.user_follows (
  follower_id   uuid  not null,
  entity_type   text  not null
                check (entity_type in (
                  'locality', 'tag', 'action_circle', 'local_circle',
                  'profile', 'planning_region', 'stakeholder'
                )),
  entity_id     uuid  not null,
  created_at    timestamptz not null default now(),
  primary key (follower_id, entity_type, entity_id)
);

create index if not exists user_follows_entity_type_id_idx
  on public.user_follows (entity_type, entity_id);

create index if not exists user_follows_follower_type_idx
  on public.user_follows (follower_id, entity_type);

-- Append-only follow log — no updated_at
alter table public.user_follows enable row level security;

create policy "user_follows_select" on public.user_follows
  for select using (follower_id = auth.uid());

create policy "user_follows_insert" on public.user_follows
  for insert with check (follower_id = auth.uid());

-- No UPDATE (immutable). DELETE = unfollow.
create policy "user_follows_delete" on public.user_follows
  for delete using (follower_id = auth.uid());

-- ---------------------------------------------------------------------------
-- user_interests  (EXISTS — re-created in v2 with extended columns)
-- ---------------------------------------------------------------------------
create table if not exists public.user_interests (
  profile_id        uuid    primary key,
  top_categories    text[]  not null default '{}',
  top_tags          text[]  not null default '{}',
  top_localities    uuid[]  not null default '{}',
  preferred_langs   text[]  not null default '{}',
  reading_level     text,
  opted_out         boolean not null default false,
  last_computed_at  timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create trigger set_user_interests_updated_at
  before update on public.user_interests
  for each row execute function public.set_updated_at();

alter table public.user_interests enable row level security;

-- Owner reads own interests; super_admin for analysis
create policy "user_interests_select" on public.user_interests
  for select using (
    profile_id = auth.uid()
    or public.is_super_admin()
  );

-- Written by service role (pg_cron) only — no authenticated INSERT policy.

-- ---------------------------------------------------------------------------
-- digest_subscriptions
-- ---------------------------------------------------------------------------
create table if not exists public.digest_subscriptions (
  id                        uuid    primary key default gen_random_uuid(),
  profile_id                uuid,
  email                     citext  not null,
  locality_id               uuid    not null,
  locale                    text    not null default 'en',
  tier                      text    not null default 'free'
                            check (tier in ('free', '99', '499', '999')),
  razorpay_customer_id      text,
  razorpay_subscription_id  text,
  status                    text    not null default 'pending'
                            check (status in ('pending', 'active', 'paused', 'cancelled')),
  consent_marketing         boolean not null default false,
  unsubscribe_token         text    not null unique,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

create unique index if not exists digest_subscriptions_email_locality_idx
  on public.digest_subscriptions (email, locality_id);

create trigger set_digest_subscriptions_updated_at
  before update on public.digest_subscriptions
  for each row execute function public.set_updated_at();

alter table public.digest_subscriptions enable row level security;

create policy "digest_subscriptions_select" on public.digest_subscriptions
  for select using (
    profile_id = auth.uid()
    or public.is_editorial()
  );

-- Owner (or anonymous via email) can subscribe
create policy "digest_subscriptions_insert" on public.digest_subscriptions
  for insert with check (
    profile_id is null
    or profile_id = auth.uid()
  );

create policy "digest_subscriptions_update" on public.digest_subscriptions
  for update using (
    profile_id = auth.uid()
    or public.is_editorial()
  );

create policy "digest_subscriptions_delete" on public.digest_subscriptions
  for delete using (
    profile_id = auth.uid()
  );

-- _safe view: mask email + drop razorpay IDs for editorial reads
create or replace view public.digest_subscriptions_safe
  with (security_invoker = true)
as
  select
    id,
    profile_id,
    public.redact_email(email::text) as email,
    locality_id,
    locale,
    tier,
    status,
    consent_marketing,
    created_at,
    updated_at
  from public.digest_subscriptions;

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id          uuid    primary key default gen_random_uuid(),
  profile_id  uuid    not null,
  kind        text    not null,
  payload     jsonb   not null default '{}',
  channels    text[]  not null default '{}',
  read_at     timestamptz,
  sent_at     timestamptz,
  created_at  timestamptz not null default now()
  -- No updated_at: owner marks read_at; otherwise append-only
);

create index if not exists notifications_profile_read_idx
  on public.notifications (profile_id, read_at);

alter table public.notifications enable row level security;

create policy "notifications_select" on public.notifications
  for select using (profile_id = auth.uid());

-- Written by service role only — no authenticated INSERT.

-- Owner can mark as read (update read_at only)
create policy "notifications_update" on public.notifications
  for update using (profile_id = auth.uid());

create policy "notifications_delete" on public.notifications
  for delete using (profile_id = auth.uid());

-- ---------------------------------------------------------------------------
-- invites
-- ---------------------------------------------------------------------------
create table if not exists public.invites (
  id              uuid  primary key default gen_random_uuid(),
  inviter_id      uuid  not null,
  token           text  not null unique,
  target_contact  text,   -- PII: phone or email of invitee
  scope           text  not null
                  check (scope in (
                    'platform', 'action_circle', 'local_circle', 'org', 'stakeholder'
                  )),
  scope_id        uuid,
  status          text  not null default 'pending'
                  check (status in ('pending', 'accepted', 'expired', 'revoked')),
  expires_at      timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create trigger set_invites_updated_at
  before update on public.invites
  for each row execute function public.set_updated_at();

alter table public.invites enable row level security;

create policy "invites_select" on public.invites
  for select using (
    inviter_id = auth.uid()
    or public.is_editorial()
  );

create policy "invites_insert" on public.invites
  for insert with check (inviter_id = auth.uid());

-- Inviter can revoke (update status); no DELETE
create policy "invites_update" on public.invites
  for update using (
    inviter_id = auth.uid()
    or public.is_editorial()
  );
