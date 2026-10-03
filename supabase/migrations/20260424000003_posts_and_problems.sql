-- =============================================================================
-- P1: posts shell + problems as the first type
-- Branch: p1/posts-problems
-- Apply to: SevaPremi-Test AND SevaPremi-Live
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists vector;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- Extend profiles for P1 features
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists reputation    int     not null default 0,
  add column if not exists consent_jsonb jsonb   not null default '{}';

-- ---------------------------------------------------------------------------
-- localities  (minimal table; admin hierarchy → P5)
-- ---------------------------------------------------------------------------
create table public.localities (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text unique not null,
  type       text not null check (type in ('state','district','taluka','ward','pincode','city')),
  parent_id  uuid null references public.localities(id),
  lat        numeric(9,6) null,
  lng        numeric(9,6) null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- tag_registry  (self-ref for replaces_with added after table creation)
-- ---------------------------------------------------------------------------
create table public.tag_registry (
  canonical_tag       text primary key,
  display_label_i18n  jsonb not null default '{}',
  aliases             text[] not null default '{}',
  category            text null,
  status              text not null default 'suggested'
                      check (status in ('active','suggested','deprecated')),
  replaces_with       text null,
  usage_count         int not null default 0,
  approved_by         uuid null references public.profiles(id),
  approved_at         timestamptz null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

alter table public.tag_registry
  add constraint tag_registry_replaces_with_fk
  foreign key (replaces_with) references public.tag_registry(canonical_tag);

-- ---------------------------------------------------------------------------
-- category_meta  (sensitivity flags for threshold guardrail)
-- ---------------------------------------------------------------------------
create table public.category_meta (
  category  text primary key,
  sensitive boolean not null default false,
  notes     text null
);

-- ---------------------------------------------------------------------------
-- posts  (universal shareable shell)
-- ---------------------------------------------------------------------------
create table public.posts (
  id                     uuid primary key default gen_random_uuid(),
  type                   text not null check (type in ('problem','solution','idea','story')),
  slug                   text unique not null,
  author_id              uuid not null references public.profiles(id),
  locality_id            uuid null references public.localities(id),
  source_lang            text not null,
  source_modality        text not null default 'text'
                         check (source_modality in ('text','voice','image_ocr')),
  visibility             text not null default 'public'
                         check (visibility in ('public','unlisted','private')),
  moderation_status      text not null default 'visible'
                         check (moderation_status in ('visible','under_review','hidden','removed')),
  is_editorial           boolean not null default false,
  adopted_from_editorial boolean not null default false,
  adopted_at             timestamptz null,
  adopted_by             uuid null references public.profiles(id),
  flag_count             int not null default 0,
  view_count             int not null default 0,
  edited_at              timestamptz null,
  geo_blocked_in         text[] not null default '{}',
  canonical_post_id      uuid null references public.posts(id),
  tags                   text[] not null default '{}',
  like_count             int not null default 0,
  up_count               int not null default 0,
  down_count             int not null default 0,
  save_count             int not null default 0,
  share_count            int not null default 0,
  comment_count          int not null default 0,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create index posts_type_created_at_idx on public.posts (type, created_at desc);
create index posts_locality_type_idx   on public.posts (locality_id, type);
create index posts_tags_gin_idx        on public.posts using gin (tags);
create index posts_slug_idx            on public.posts (slug);
create index posts_author_idx          on public.posts (author_id);

-- ---------------------------------------------------------------------------
-- post_i18n  (locale-keyed content + full-text search vector)
-- ---------------------------------------------------------------------------
create table public.post_i18n (
  post_id    uuid not null references public.posts(id) on delete cascade,
  locale     text not null,
  title      text not null,
  body       text not null,
  search_tsv tsvector generated always as
               (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(body,''))) stored,
  primary key (post_id, locale)
);

create index post_i18n_search_tsv_gin on public.post_i18n using gin (search_tsv);

-- ---------------------------------------------------------------------------
-- post_media
-- ---------------------------------------------------------------------------
create table public.post_media (
  id             uuid primary key default gen_random_uuid(),
  post_id        uuid not null references public.posts(id) on delete cascade,
  kind           text not null check (kind in ('image','video','audio')),
  storage_path   text not null,
  public_url     text null,
  width          int null,
  height         int null,
  duration_s     int null,
  alt_text       text null,
  captions_path  text null,
  transcript     text null,
  position       int not null default 0,
  created_by     uuid not null references public.profiles(id),
  created_at     timestamptz not null default now(),
  constraint media_a11y check (
    (kind = 'image' and alt_text is not null and length(alt_text) >= 3)
    or (kind = 'video' and (captions_path is not null or transcript is not null))
    or (kind = 'audio' and transcript is not null)
  )
);

-- ---------------------------------------------------------------------------
-- problem_details  (sidecar for type='problem')
-- ---------------------------------------------------------------------------
create table public.problem_details (
  post_id            uuid primary key references public.posts(id) on delete cascade,
  category           text not null,
  severity           smallint not null check (severity between 1 and 5),
  status             text not null default 'reported'
                     check (status in ('reported','acknowledged','in_progress','resolved','closed')),
  status_changed_at  timestamptz not null default now(),
  status_changed_by  uuid null references public.profiles(id),
  pincode            text null,
  lat                numeric(9,6) null,
  lng                numeric(9,6) null
);

-- ---------------------------------------------------------------------------
-- post_reactions
-- ---------------------------------------------------------------------------
create table public.post_reactions (
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  kind       text not null check (kind in ('up','down','save','like')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id, kind)
);

-- ---------------------------------------------------------------------------
-- post_flags
-- ---------------------------------------------------------------------------
create table public.post_flags (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.posts(id) on delete cascade,
  reporter_id uuid null references public.profiles(id),
  reason      text not null check (reason in
                ('spam','abuse','misinformation','off_topic',
                 'duplicate','illegal','other')),
  note        text null,
  status      text not null default 'open'
              check (status in ('open','reviewing','upheld','dismissed')),
  created_at  timestamptz not null default now(),
  resolved_by uuid null references public.profiles(id),
  resolved_at timestamptz null
);

create index post_flags_post_id_status_idx on public.post_flags (post_id, status, created_at);

-- ---------------------------------------------------------------------------
-- post_moderation_actions  (append-only audit log)
-- ---------------------------------------------------------------------------
create table public.post_moderation_actions (
  id           uuid primary key default gen_random_uuid(),
  post_id      uuid not null references public.posts(id) on delete cascade,
  moderator_id uuid not null references public.profiles(id),
  action       text not null check (action in
                 ('hide','unhide','remove','restore','feature',
                  'unfeature','warn_author','adopt_editorial')),
  reason       text null,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- moderator_roles
-- ---------------------------------------------------------------------------
create table public.moderator_roles (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles(id) on delete cascade,
  role              text not null check (role in
                      ('super_admin','content_admin','moderator','limits_admin')),
  scope_locality_id uuid null references public.localities(id),
  scope_language    text null,
  scope_category    text null,
  granted_by        uuid not null references public.profiles(id),
  granted_at        timestamptz not null default now(),
  revoked_at        timestamptz null
);

-- Prevent duplicate active grants (NULLs treated as not distinct in PG 15+)
create unique index moderator_roles_unique_active_idx
  on public.moderator_roles
    (user_id, role, scope_locality_id, scope_language, scope_category)
  nulls not distinct
  where revoked_at is null;

-- ---------------------------------------------------------------------------
-- post_features  (pinning / promotion — always time-boxed)
-- ---------------------------------------------------------------------------
create table public.post_features (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.posts(id) on delete cascade,
  scope       text not null check (scope in ('homepage','locality','category','tag')),
  scope_value text null,
  priority    int not null default 0,
  starts_at   timestamptz not null default now(),
  ends_at     timestamptz not null,
  featured_by uuid not null references public.profiles(id),
  reason      text null,
  created_at  timestamptz not null default now()
);

create index post_features_active_idx on public.post_features (scope, scope_value, ends_at);

-- ---------------------------------------------------------------------------
-- post_share_events
-- ---------------------------------------------------------------------------
create table public.post_share_events (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  channel    text not null,
  user_id    uuid null references public.profiles(id),
  ip_hash    text null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- post_revisions  (append-only edit history)
-- ---------------------------------------------------------------------------
create table public.post_revisions (
  id           uuid primary key default gen_random_uuid(),
  post_id      uuid not null references public.posts(id) on delete cascade,
  locale       text not null,
  editor_id    uuid not null references public.profiles(id),
  title_before text not null,
  body_before  text not null,
  edited_at    timestamptz not null default now(),
  reason       text null
);

-- ---------------------------------------------------------------------------
-- share_attributions  (10-day referral window)
-- ---------------------------------------------------------------------------
create table public.share_attributions (
  share_event_id     uuid primary key references public.post_share_events(id) on delete cascade,
  ref_code           text unique not null,
  attributed_user_id uuid null references public.profiles(id),
  attributed_at      timestamptz null
);

-- ---------------------------------------------------------------------------
-- user_interests  (aggregated personalization profile; nightly recomputed)
-- ---------------------------------------------------------------------------
create table public.user_interests (
  user_id         uuid primary key references public.profiles(id) on delete cascade,
  top_categories  text[] not null default '{}',
  top_tags        text[] not null default '{}',
  top_localities  uuid[] not null default '{}',
  preferred_langs text[] not null default '{}',
  reading_level   text null,
  opted_out       boolean not null default false,
  updated_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- rate_limit_policies  (admin-editable at runtime)
-- ---------------------------------------------------------------------------
create table public.rate_limit_policies (
  id           uuid primary key default gen_random_uuid(),
  tier         text not null check (tier in
                 ('anon','member_free','member_paid','trusted',
                  'moderator','content_admin','super_admin')),
  action       text not null,
  limit_value  int not null,
  window_sec   int not null,
  notes        text null,
  updated_by   uuid not null references public.profiles(id),
  updated_at   timestamptz not null default now(),
  unique (tier, action)
);

-- ---------------------------------------------------------------------------
-- rate_limit_counters  (IP-bucketed for anonymous actions only)
-- ---------------------------------------------------------------------------
create table public.rate_limit_counters (
  subject_key  text not null,
  action       text not null,
  window_start timestamptz not null,
  count        int not null default 0,
  primary key (subject_key, action, window_start)
);

-- ---------------------------------------------------------------------------
-- post_duplicate_suggestions
-- ---------------------------------------------------------------------------
create table public.post_duplicate_suggestions (
  id                     uuid primary key default gen_random_uuid(),
  post_id                uuid not null references public.posts(id) on delete cascade,
  suggested_canonical_id uuid not null references public.posts(id) on delete cascade,
  score                  numeric(4,3) not null,
  source                 text not null check (source in ('heuristic','user','ai')),
  suggested_by           uuid null references public.profiles(id),
  status                 text not null default 'open'
                         check (status in ('open','accepted','rejected')),
  created_at             timestamptz not null default now(),
  resolved_by            uuid null references public.profiles(id),
  resolved_at            timestamptz null,
  unique (post_id, suggested_canonical_id)
);

create index post_dup_suggestions_open_idx
  on public.post_duplicate_suggestions (post_id, status)
  where status = 'open';

-- ---------------------------------------------------------------------------
-- system_thresholds  (tunable numbers, scoped; lookup priority: L+C > L > C > global)
-- ---------------------------------------------------------------------------
create table public.system_thresholds (
  id                uuid primary key default gen_random_uuid(),
  key               text not null,
  scope_locality_id uuid null references public.localities(id),
  scope_category    text null,
  value             int not null,
  notes             text null,
  updated_by        uuid not null references public.profiles(id),
  updated_at        timestamptz not null default now(),
  unique nulls not distinct (key, scope_locality_id, scope_category)
);

-- ---------------------------------------------------------------------------
-- seed_runs  (idempotency guard for seed scripts)
-- ---------------------------------------------------------------------------
create table public.seed_runs (
  seed_name  text primary key,
  ran_at     timestamptz not null default now(),
  ran_by     text not null,
  row_count  int not null
);

-- =============================================================================
-- FUNCTIONS
-- =============================================================================

-- Reuse existing set_updated_at() — already created in migration 000001.

-- ---------------------------------------------------------------------------
-- is_super_admin()  — SECURITY DEFINER to avoid RLS recursion
-- ---------------------------------------------------------------------------
create or replace function public.is_super_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from moderator_roles
    where user_id = auth.uid()
      and role = 'super_admin'
      and revoked_at is null
  );
$$;

-- ---------------------------------------------------------------------------
-- is_content_admin()
-- ---------------------------------------------------------------------------
create or replace function public.is_content_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from moderator_roles
    where user_id = auth.uid()
      and role in ('super_admin','content_admin')
      and revoked_at is null
  );
$$;

-- ---------------------------------------------------------------------------
-- get_user_tier(p_user_id)
-- Returns: super_admin | content_admin | limits_admin | moderator | trusted | member_free | anon
-- ---------------------------------------------------------------------------
create or replace function public.get_user_tier(p_user_id uuid)
returns text
language plpgsql stable security definer set search_path = public as $$
declare
  v_tier text;
begin
  if p_user_id is null then
    return 'anon';
  end if;

  -- Check for admin/mod roles (highest first)
  select case role
    when 'super_admin'   then 'super_admin'
    when 'content_admin' then 'content_admin'
    when 'limits_admin'  then 'limits_admin'
    when 'moderator'     then 'moderator'
  end into v_tier
  from moderator_roles
  where user_id = p_user_id
    and revoked_at is null
  order by case role
    when 'super_admin'   then 1
    when 'content_admin' then 2
    when 'limits_admin'  then 3
    when 'moderator'     then 4
    else 5
  end
  limit 1;

  if v_tier is not null then
    return v_tier;
  end if;

  -- Trusted: reputation >= 500, account >= 30 days, zero upheld flags in last 90d
  if exists (
    select 1 from profiles p
    where p.id = p_user_id
      and p.reputation >= 500
      and p.created_at <= now() - interval '30 days'
      and not exists (
        select 1 from post_flags pf
        where pf.reporter_id = p_user_id
          and pf.status = 'upheld'
          and pf.resolved_at >= now() - interval '90 days'
      )
  ) then
    return 'trusted';
  end if;

  -- member_free: any authenticated profile
  if exists (select 1 from profiles where id = p_user_id) then
    return 'member_free';
  end if;

  return 'anon';
end;
$$;

-- ---------------------------------------------------------------------------
-- flag_weight(reporter_id)  — weight for auto-hide calculation
-- ---------------------------------------------------------------------------
create or replace function public.flag_weight(p_reporter_id uuid)
returns int
language plpgsql stable security definer set search_path = public as $$
begin
  case public.get_user_tier(p_reporter_id)
    when 'super_admin'   then return 10000;
    when 'content_admin' then return 10000;
    when 'moderator'     then return 10000;
    when 'trusted'       then return 5;
    when 'member_paid'   then return 3;
    when 'limits_admin'  then return 3;
    when 'member_free'   then return 2;
    else                      return 1;  -- anon
  end case;
end;
$$;

-- ---------------------------------------------------------------------------
-- resolve_threshold(key, locality_id, category)
-- Priority: (L,C) > (L,null) > (null,C) > (null,null)
-- ---------------------------------------------------------------------------
create or replace function public.resolve_threshold(
  p_key         text,
  p_locality_id uuid,
  p_category    text
)
returns int
language plpgsql stable security definer set search_path = public as $$
declare
  v_value int;
begin
  select value into v_value
  from system_thresholds
  where key = p_key
  order by
    case
      when scope_locality_id = p_locality_id and scope_category = p_category then 1
      when scope_locality_id = p_locality_id and scope_category is null       then 2
      when scope_locality_id is null          and scope_category = p_category then 3
      when scope_locality_id is null          and scope_category is null      then 4
      else 5
    end,
    id  -- stable tiebreaker
  limit 1;

  return coalesce(v_value, 10);
end;
$$;

-- ---------------------------------------------------------------------------
-- can_moderate(user_id, post_id)
-- ---------------------------------------------------------------------------
create or replace function public.can_moderate(p_user_id uuid, p_post_id uuid)
returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  v_locality_id uuid;
  v_category    text;
begin
  if p_user_id is null then
    return false;
  end if;

  select p.locality_id, pd.category
  into v_locality_id, v_category
  from posts p
  left join problem_details pd on pd.post_id = p.id
  where p.id = p_post_id;

  return exists (
    select 1 from moderator_roles mr
    where mr.user_id = p_user_id
      and mr.revoked_at is null
      and (
        mr.role in ('super_admin','content_admin')  -- global roles
        or (
          mr.role in ('moderator','limits_admin')
          and (mr.scope_locality_id is null or mr.scope_locality_id = v_locality_id)
          and (mr.scope_category    is null or mr.scope_category    = v_category)
        )
      )
  );
end;
$$;

-- =============================================================================
-- TRIGGER FUNCTIONS
-- =============================================================================

-- ---------------------------------------------------------------------------
-- maintain reaction counters on posts
-- ---------------------------------------------------------------------------
create or replace function public.maintain_reaction_counts()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_post_id uuid;
  v_kind    text;
  v_delta   int;
begin
  if tg_op = 'INSERT' then
    v_post_id := new.post_id; v_kind := new.kind; v_delta := 1;
  elsif tg_op = 'DELETE' then
    v_post_id := old.post_id; v_kind := old.kind; v_delta := -1;
  else
    return new;
  end if;

  case v_kind
    when 'up'   then update posts set up_count   = up_count   + v_delta where id = v_post_id;
    when 'down' then update posts set down_count = down_count + v_delta where id = v_post_id;
    when 'save' then update posts set save_count = save_count + v_delta where id = v_post_id;
    when 'like' then update posts set like_count = like_count + v_delta where id = v_post_id;
    else null;
  end case;

  return coalesce(new, old);
end;
$$;

create trigger post_reactions_maintain_counts
after insert or delete on public.post_reactions
for each row execute function public.maintain_reaction_counts();

-- ---------------------------------------------------------------------------
-- maintain share_count on posts
-- ---------------------------------------------------------------------------
create or replace function public.maintain_share_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update posts set share_count = share_count + 1 where id = new.post_id;
  return new;
end;
$$;

create trigger post_share_events_maintain_count
after insert on public.post_share_events
for each row execute function public.maintain_share_count();

-- ---------------------------------------------------------------------------
-- snapshot post_i18n before UPDATE → writes to post_revisions
-- ---------------------------------------------------------------------------
create or replace function public.snapshot_post_revision()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into post_revisions (post_id, locale, editor_id, title_before, body_before, edited_at)
  values (old.post_id, old.locale, auth.uid(), old.title, old.body, now());

  -- Mark post as edited
  update posts set edited_at = now() where id = old.post_id;

  return new;
end;
$$;

create trigger post_i18n_revision_snapshot
before update on public.post_i18n
for each row
when (old.title is distinct from new.title or old.body is distinct from new.body)
execute function public.snapshot_post_revision();

-- ---------------------------------------------------------------------------
-- normalize tags on posts insert/update
-- ---------------------------------------------------------------------------
create or replace function public.normalize_post_tags()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  normalized   text[] := '{}';
  raw_tag      text;
  canonical    text;
  replacement  text;
begin
  foreach raw_tag in array new.tags loop
    -- 1. Exact canonical match
    select tr.canonical_tag, tr.status, tr.replaces_with
    into canonical, replacement, replacement  -- reuse for status check
    from tag_registry tr
    where tr.canonical_tag = raw_tag
    limit 1;

    if not found then
      -- 2. Alias match
      select tr.canonical_tag into canonical
      from tag_registry tr
      where raw_tag = any(tr.aliases)
      limit 1;
    end if;

    if found then
      -- 3. If deprecated, follow replaces_with
      declare
        v_status text;
        v_rep    text;
      begin
        select status, replaces_with into v_status, v_rep
        from tag_registry where canonical_tag = canonical;
        if v_status = 'deprecated' and v_rep is not null then
          canonical := v_rep;
        end if;
      end;
    else
      -- 4. Unknown: upsert as suggested
      insert into tag_registry (canonical_tag, status, usage_count)
      values (raw_tag, 'suggested', 1)
      on conflict (canonical_tag) do update set usage_count = tag_registry.usage_count + 1;
      canonical := raw_tag;
    end if;

    normalized := array_append(normalized, canonical);
  end loop;

  -- Deduplicate while preserving order
  select array_agg(distinct t) into normalized from unnest(normalized) t;
  new.tags := normalized;
  return new;
end;
$$;

create trigger posts_normalize_tags
before insert or update of tags on public.posts
for each row execute function public.normalize_post_tags();

-- ---------------------------------------------------------------------------
-- auto-hide posts when weighted flag sum reaches threshold
-- ---------------------------------------------------------------------------
create or replace function public.post_flags_auto_hide()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_locality_id    uuid;
  v_category       text;
  v_weighted_sum   int;
  v_threshold      int;
begin
  -- Get post metadata
  select p.locality_id, pd.category
  into v_locality_id, v_category
  from posts p
  left join problem_details pd on pd.post_id = p.id
  where p.id = new.post_id;

  -- Weighted sum of open flags in last 24h
  select coalesce(sum(public.flag_weight(pf.reporter_id)), 0)
  into v_weighted_sum
  from post_flags pf
  where pf.post_id = new.post_id
    and pf.status = 'open'
    and pf.created_at >= now() - interval '24 hours';

  -- Resolve threshold for this (locality, category)
  v_threshold := public.resolve_threshold('auto_hide_weighted_flags', v_locality_id, v_category);

  -- Auto-hide
  if v_weighted_sum >= v_threshold then
    update posts
    set moderation_status = 'under_review'
    where id = new.post_id
      and moderation_status = 'visible';
  end if;

  -- Update denormalized flag_count
  update posts
  set flag_count = (
    select count(*) from post_flags
    where post_id = new.post_id and status = 'open'
  )
  where id = new.post_id;

  return new;
end;
$$;

create trigger post_flags_auto_hide_trigger
after insert on public.post_flags
for each row execute function public.post_flags_auto_hide();

-- ---------------------------------------------------------------------------
-- system_thresholds: sensitive-category floor guard
-- ---------------------------------------------------------------------------
create or replace function public.system_thresholds_sensitive_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_sensitive   boolean;
  v_global_floor int;
begin
  -- Only applies when a locality-scoped row targets a sensitive category
  if new.scope_category is null or new.scope_locality_id is null then
    return new;
  end if;

  select sensitive into v_sensitive
  from category_meta
  where category = new.scope_category;

  if not found or not v_sensitive then
    return new;
  end if;

  -- Get global floor (scope_locality_id is null AND scope_category is null)
  select value into v_global_floor
  from system_thresholds
  where key = new.key
    and scope_locality_id is null
    and scope_category is null;

  if v_global_floor is not null and new.value > v_global_floor then
    raise exception
      'Cannot relax auto-hide threshold for sensitive category "%" '
      'beyond global floor % (attempted %)',
      new.scope_category, v_global_floor, new.value;
  end if;

  return new;
end;
$$;

create trigger system_thresholds_sensitive_guard_trigger
before insert or update on public.system_thresholds
for each row execute function public.system_thresholds_sensitive_guard();

-- ---------------------------------------------------------------------------
-- updated_at triggers (reuse existing set_updated_at function)
-- ---------------------------------------------------------------------------
create trigger posts_set_updated_at
before update on public.posts
for each row execute function public.set_updated_at();

create trigger tag_registry_set_updated_at
before update on public.tag_registry
for each row execute function public.set_updated_at();

create trigger user_interests_set_updated_at
before update on public.user_interests
for each row execute function public.set_updated_at();

create trigger rate_limit_policies_set_updated_at
before update on public.rate_limit_policies
for each row execute function public.set_updated_at();

create trigger system_thresholds_set_updated_at
before update on public.system_thresholds
for each row execute function public.set_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================

-- ---------------------------------------------------------------------------
-- localities — public read, no user writes
-- ---------------------------------------------------------------------------
alter table public.localities enable row level security;

create policy localities_select_public on public.localities
  for select using (true);

-- ---------------------------------------------------------------------------
-- tag_registry — public read; content_admin writes
-- ---------------------------------------------------------------------------
alter table public.tag_registry enable row level security;

create policy tag_registry_select_public on public.tag_registry
  for select using (true);

create policy tag_registry_insert_content_admin on public.tag_registry
  for insert to authenticated
  with check (public.is_content_admin());

create policy tag_registry_update_content_admin on public.tag_registry
  for update to authenticated
  using (public.is_content_admin())
  with check (public.is_content_admin());

-- ---------------------------------------------------------------------------
-- category_meta — public read; super_admin writes
-- ---------------------------------------------------------------------------
alter table public.category_meta enable row level security;

create policy category_meta_select_public on public.category_meta
  for select using (true);

create policy category_meta_insert_super_admin on public.category_meta
  for insert to authenticated
  with check (public.is_super_admin());

create policy category_meta_update_super_admin on public.category_meta
  for update to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- posts
-- ---------------------------------------------------------------------------
alter table public.posts enable row level security;

-- Public posts visible to all; private only to author
create policy posts_select on public.posts
  for select
  using (
    (visibility = 'public' and moderation_status in ('visible','under_review'))
    or auth.uid() = author_id
    or public.can_moderate(auth.uid(), id)
  );

-- Authenticated users can insert their own posts
create policy posts_insert on public.posts
  for insert to authenticated
  with check (auth.uid() = author_id);

-- Author can update own posts
create policy posts_update_own on public.posts
  for update to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

-- Moderators can update (for moderation_status, geo_blocked_in, etc.)
create policy posts_update_moderate on public.posts
  for update to authenticated
  using (public.can_moderate(auth.uid(), id));

-- No DELETE — soft-delete via visibility='private'

-- ---------------------------------------------------------------------------
-- post_i18n
-- ---------------------------------------------------------------------------
alter table public.post_i18n enable row level security;

create policy post_i18n_select on public.post_i18n
  for select
  using (
    exists (
      select 1 from posts p where p.id = post_i18n.post_id
      and (
        (p.visibility = 'public' and p.moderation_status in ('visible','under_review'))
        or auth.uid() = p.author_id
        or public.can_moderate(auth.uid(), p.id)
      )
    )
  );

create policy post_i18n_insert on public.post_i18n
  for insert to authenticated
  with check (
    exists (
      select 1 from posts p where p.id = post_i18n.post_id and p.author_id = auth.uid()
    )
  );

create policy post_i18n_update on public.post_i18n
  for update to authenticated
  using (
    exists (
      select 1 from posts p where p.id = post_i18n.post_id and p.author_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- post_media
-- ---------------------------------------------------------------------------
alter table public.post_media enable row level security;

create policy post_media_select on public.post_media
  for select
  using (
    exists (
      select 1 from posts p where p.id = post_media.post_id
      and (
        (p.visibility = 'public' and p.moderation_status in ('visible','under_review'))
        or auth.uid() = p.author_id
      )
    )
  );

create policy post_media_insert on public.post_media
  for insert to authenticated
  with check (
    auth.uid() = created_by
    and exists (
      select 1 from posts p where p.id = post_media.post_id and p.author_id = auth.uid()
    )
  );

-- No UPDATE/DELETE — media is immutable once committed

-- ---------------------------------------------------------------------------
-- problem_details
-- ---------------------------------------------------------------------------
alter table public.problem_details enable row level security;

create policy problem_details_select on public.problem_details
  for select
  using (
    exists (
      select 1 from posts p where p.id = problem_details.post_id
      and (
        (p.visibility = 'public' and p.moderation_status in ('visible','under_review'))
        or auth.uid() = p.author_id
        or public.can_moderate(auth.uid(), p.id)
      )
    )
  );

create policy problem_details_insert on public.problem_details
  for insert to authenticated
  with check (
    exists (
      select 1 from posts p where p.id = problem_details.post_id and p.author_id = auth.uid()
    )
  );

create policy problem_details_update on public.problem_details
  for update to authenticated
  using (
    exists (
      select 1 from posts p where p.id = problem_details.post_id and p.author_id = auth.uid()
    )
    or public.can_moderate(auth.uid(), problem_details.post_id)
  );

-- ---------------------------------------------------------------------------
-- post_reactions
-- ---------------------------------------------------------------------------
alter table public.post_reactions enable row level security;

create policy post_reactions_select_public on public.post_reactions
  for select using (true);

create policy post_reactions_insert on public.post_reactions
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy post_reactions_delete on public.post_reactions
  for delete to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- post_flags
-- ---------------------------------------------------------------------------
alter table public.post_flags enable row level security;

-- Anyone (incl. anon) can report; reporter_id must match uid or be null
create policy post_flags_insert on public.post_flags
  for insert
  with check (reporter_id is null or auth.uid() = reporter_id);

-- Reporters see their own; moderators see all in their scope
create policy post_flags_select on public.post_flags
  for select
  using (
    auth.uid() = reporter_id
    or public.can_moderate(auth.uid(), post_id)
  );

-- Only moderators can update status (reviewing / upheld / dismissed)
create policy post_flags_update on public.post_flags
  for update to authenticated
  using (public.can_moderate(auth.uid(), post_id));

-- ---------------------------------------------------------------------------
-- post_moderation_actions  (append-only; no update/delete)
-- ---------------------------------------------------------------------------
alter table public.post_moderation_actions enable row level security;

create policy post_moderation_actions_select on public.post_moderation_actions
  for select
  using (
    -- Author sees actions on their posts
    exists (
      select 1 from posts p
      where p.id = post_moderation_actions.post_id and p.author_id = auth.uid()
    )
    or public.can_moderate(auth.uid(), post_id)
  );

create policy post_moderation_actions_insert on public.post_moderation_actions
  for insert to authenticated
  with check (
    auth.uid() = moderator_id
    and public.can_moderate(auth.uid(), post_id)
  );

-- ---------------------------------------------------------------------------
-- moderator_roles
-- ---------------------------------------------------------------------------
alter table public.moderator_roles enable row level security;

create policy moderator_roles_select on public.moderator_roles
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_super_admin()
  );

create policy moderator_roles_insert on public.moderator_roles
  for insert to authenticated
  with check (public.is_super_admin());

create policy moderator_roles_update on public.moderator_roles
  for update to authenticated
  using (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- post_features
-- ---------------------------------------------------------------------------
alter table public.post_features enable row level security;

-- Active features are public (query filters now() between starts_at and ends_at)
create policy post_features_select_public on public.post_features
  for select using (true);

create policy post_features_insert on public.post_features
  for insert to authenticated
  with check (
    auth.uid() = featured_by
    and public.can_moderate(auth.uid(), post_id)
  );

-- ---------------------------------------------------------------------------
-- post_share_events
-- ---------------------------------------------------------------------------
alter table public.post_share_events enable row level security;

-- Anyone can record a share
create policy post_share_events_insert on public.post_share_events
  for insert
  with check (user_id is null or auth.uid() = user_id);

-- Authors see shares on their posts; admins see all
create policy post_share_events_select on public.post_share_events
  for select to authenticated
  using (
    exists (
      select 1 from posts p
      where p.id = post_share_events.post_id and p.author_id = auth.uid()
    )
    or public.can_moderate(auth.uid(), post_id)
  );

-- ---------------------------------------------------------------------------
-- post_revisions  (append-only; trigger inserts via security definer)
-- ---------------------------------------------------------------------------
alter table public.post_revisions enable row level security;

create policy post_revisions_select on public.post_revisions
  for select to authenticated
  using (
    exists (
      select 1 from posts p
      where p.id = post_revisions.post_id and p.author_id = auth.uid()
    )
    or public.can_moderate(auth.uid(), post_id)
  );

-- No INSERT/UPDATE/DELETE policies — only the trigger (security definer) writes here

-- ---------------------------------------------------------------------------
-- share_attributions
-- ---------------------------------------------------------------------------
alter table public.share_attributions enable row level security;

create policy share_attributions_select on public.share_attributions
  for select to authenticated
  using (attributed_user_id = auth.uid() or public.is_super_admin());

-- Server action writes via service role / security definer function; no direct user insert

-- ---------------------------------------------------------------------------
-- user_interests
-- ---------------------------------------------------------------------------
alter table public.user_interests enable row level security;

create policy user_interests_select on public.user_interests
  for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

create policy user_interests_insert on public.user_interests
  for insert to authenticated
  with check (user_id = auth.uid());

create policy user_interests_update on public.user_interests
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- rate_limit_policies
-- ---------------------------------------------------------------------------
alter table public.rate_limit_policies enable row level security;

create policy rate_limit_policies_select on public.rate_limit_policies
  for select to authenticated using (true);

create policy rate_limit_policies_insert on public.rate_limit_policies
  for insert to authenticated
  with check (public.is_super_admin());

create policy rate_limit_policies_update on public.rate_limit_policies
  for update to authenticated
  using (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- rate_limit_counters  (server-side only; no user RLS)
-- ---------------------------------------------------------------------------
alter table public.rate_limit_counters enable row level security;
-- No policies: service role only

-- ---------------------------------------------------------------------------
-- post_duplicate_suggestions
-- ---------------------------------------------------------------------------
alter table public.post_duplicate_suggestions enable row level security;

create policy post_dup_suggestions_select on public.post_duplicate_suggestions
  for select to authenticated
  using (
    exists (
      select 1 from posts p
      where (p.id = post_duplicate_suggestions.post_id
          or p.id = post_duplicate_suggestions.suggested_canonical_id)
        and p.author_id = auth.uid()
    )
    or public.can_moderate(auth.uid(), post_id)
  );

-- Inserted by server action (heuristic) and by users (reporting duplicates)
create policy post_dup_suggestions_insert on public.post_duplicate_suggestions
  for insert to authenticated
  with check (
    suggested_by = auth.uid()
    or public.can_moderate(auth.uid(), post_id)
  );

create policy post_dup_suggestions_update on public.post_duplicate_suggestions
  for update to authenticated
  using (public.can_moderate(auth.uid(), post_id));

-- ---------------------------------------------------------------------------
-- system_thresholds
-- ---------------------------------------------------------------------------
alter table public.system_thresholds enable row level security;

create policy system_thresholds_select on public.system_thresholds
  for select to authenticated using (true);

create policy system_thresholds_insert on public.system_thresholds
  for insert to authenticated
  with check (public.is_super_admin());

create policy system_thresholds_update on public.system_thresholds
  for update to authenticated
  using (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- seed_runs
-- ---------------------------------------------------------------------------
alter table public.seed_runs enable row level security;

create policy seed_runs_select on public.seed_runs
  for select to authenticated using (public.is_super_admin());

-- =============================================================================
-- GRANTS
-- =============================================================================

grant select on public.localities                to anon, authenticated;
grant select on public.tag_registry              to anon, authenticated;
grant insert, update on public.tag_registry      to authenticated;
grant select on public.category_meta             to anon, authenticated;
grant insert, update on public.category_meta     to authenticated;
grant select on public.posts                     to anon, authenticated;
grant insert, update on public.posts             to authenticated;
grant select on public.post_i18n                 to anon, authenticated;
grant insert, update on public.post_i18n         to authenticated;
grant select on public.post_media                to anon, authenticated;
grant insert on public.post_media                to authenticated;
grant select on public.problem_details           to anon, authenticated;
grant insert, update on public.problem_details   to authenticated;
grant select on public.post_reactions            to anon, authenticated;
grant insert, delete on public.post_reactions    to authenticated;
grant select on public.post_flags                to anon, authenticated;
grant insert on public.post_flags                to anon, authenticated;
grant update on public.post_flags                to authenticated;
grant select on public.post_moderation_actions   to authenticated;
grant insert on public.post_moderation_actions   to authenticated;
grant select, insert, update on public.moderator_roles       to authenticated;
grant select on public.post_features             to anon, authenticated;
grant insert on public.post_features             to authenticated;
grant select on public.post_share_events         to authenticated;
grant insert on public.post_share_events         to anon, authenticated;
grant select on public.post_revisions            to authenticated;
grant select on public.share_attributions        to authenticated;
grant select, insert, update on public.user_interests        to authenticated;
grant select on public.rate_limit_policies       to authenticated;
grant insert, update on public.rate_limit_policies           to authenticated;
grant select on public.post_duplicate_suggestions to authenticated;
grant insert, update on public.post_duplicate_suggestions    to authenticated;
grant select on public.system_thresholds         to authenticated;
grant insert, update on public.system_thresholds to authenticated;
grant select on public.seed_runs                 to authenticated;

-- =============================================================================
-- STORAGE BUCKETS
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('post-media',         'post-media',         true,  52428800,
   array['image/jpeg','image/png','image/webp','image/gif','video/mp4','audio/mpeg','audio/ogg','audio/webm']),
  ('post-media-private', 'post-media-private', false, 52428800,
   array['image/jpeg','image/png','image/webp','video/mp4','audio/mpeg'])
on conflict (id) do nothing;

-- Storage RLS: post-media bucket
create policy "post-media authenticated upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'post-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "post-media public read" on storage.objects
  for select using (bucket_id = 'post-media');

create policy "post-media-private authenticated upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'post-media-private'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "post-media-private owner read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'post-media-private'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- =============================================================================
-- SEED DATA
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Pilot localities (11 + ward stubs)
-- ---------------------------------------------------------------------------
insert into public.localities (id, name, slug, type, lat, lng) values
  ('10000000-0000-0000-0000-000000000001', 'Auroville',        'auroville',       'city',     11.9344, 79.8095),
  ('10000000-0000-0000-0000-000000000002', 'Tiruvannamalai',   'tiruvannamalai',  'city',     12.2253, 79.0747),
  ('10000000-0000-0000-0000-000000000003', 'Dharamshala',      'dharamshala',     'city',     32.2190, 76.3234),
  ('10000000-0000-0000-0000-000000000004', 'Bir',              'bir',             'city',     32.0469, 76.7187),
  ('10000000-0000-0000-0000-000000000005', 'Guwahati',         'guwahati',        'city',     26.1445, 91.7362),
  ('10000000-0000-0000-0000-000000000006', 'Meghalaya',        'meghalaya',       'state',    25.4670, 91.3662),
  ('10000000-0000-0000-0000-000000000007', 'Nagaland',         'nagaland',        'state',    26.1584, 94.5624),
  ('10000000-0000-0000-0000-000000000008', 'Patdi Block',      'patdi-block',     'taluka',   23.7388, 72.1424),
  ('10000000-0000-0000-0000-000000000009', 'Bengaluru Ward',   'bengaluru-ward',  'ward',     12.9716, 77.5946),
  ('10000000-0000-0000-0000-000000000010', 'Pune Ward',        'pune-ward',       'ward',     18.5204, 73.8567),
  ('10000000-0000-0000-0000-000000000011', 'Mumbai Ward',      'mumbai-ward',     'ward',     19.0760, 72.8777),
  ('10000000-0000-0000-0000-000000000012', 'Jaipur',           'jaipur',          'city',     26.9124, 75.7873)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- category_meta (15 categories; 3 sensitive)
-- ---------------------------------------------------------------------------
insert into public.category_meta (category, sensitive, notes) values
  ('waste',         false, null),
  ('water',         false, null),
  ('sanitation',    false, null),
  ('health',        false, null),
  ('education',     false, null),
  ('public_safety', false, null),
  ('transport',     false, null),
  ('energy',        false, null),
  ('housing',       false, null),
  ('livelihood',    false, null),
  ('environment',   false, null),
  ('women_safety',  true,  'Sensitive: lower auto-hide threshold applies'),
  ('child_welfare', true,  'Sensitive: lower auto-hide threshold applies'),
  ('governance',    false, null),
  ('other',         false, null),
  ('illegal',       true,  'Sensitive: lower auto-hide threshold applies')
on conflict (category) do nothing;

-- ---------------------------------------------------------------------------
-- system_thresholds — global default
-- ---------------------------------------------------------------------------
-- We need a system user to set updated_by. We use a placeholder UUID that
-- must be replaced with the actual super_admin UUID post-deploy.
-- For local dev this is seeded again by the seed script with a real UUID.
-- ---------------------------------------------------------------------------
-- (Inserted by seed script after admin profile exists; migration just creates table.)

-- ---------------------------------------------------------------------------
-- tag_registry — 12 canonical P1 tags with hi aliases
-- ---------------------------------------------------------------------------
insert into public.tag_registry
  (canonical_tag, display_label_i18n, aliases, status, usage_count) values
  ('urban',      '{"en":"Urban","hi":"शहरी","ta":"நகர்ப்புற"}',       '{"metro","city-area"}',              'active', 0),
  ('rural',      '{"en":"Rural","hi":"ग्रामीण","ta":"கிராமப்புற"}',    '{"village","gaon","gram"}',           'active', 0),
  ('health',     '{"en":"Health","hi":"स्वास्थ्य","ta":"சுகாதாரம்"}',  '{"medical","hospital","swasthya"}',   'active', 0),
  ('water',      '{"en":"Water","hi":"पानी","ta":"தண்ணீர்"}',          '{"pani","jal","drinking-water"}',     'active', 0),
  ('waste',      '{"en":"Waste","hi":"कचरा","ta":"கழிவு"}',            '{"garbage","kachra","कचरा","trash"}', 'active', 0),
  ('education',  '{"en":"Education","hi":"शिक्षा","ta":"கல்வி"}',      '{"school","shiksha","siksha"}',       'active', 0),
  ('women',      '{"en":"Women","hi":"महिला","ta":"பெண்கள்"}',         '{"mahila","gender"}',                 'active', 0),
  ('children',   '{"en":"Children","hi":"बच्चे","ta":"குழந்தைகள்"}',   '{"bachche","kids","bal"}',            'active', 0),
  ('infra',      '{"en":"Infrastructure","hi":"बुनियादी ढाँचा","ta":"உள்கட்டமைப்பு"}', '{"roads","infrastructure","sadak"}', 'active', 0),
  ('gov-gap',    '{"en":"Government Gap","hi":"सरकारी कमी","ta":"அரசு இடைவெளி"}',     '{"government","sarkar","scheme"}',   'active', 0),
  ('tourism',    '{"en":"Tourism","hi":"पर्यटन","ta":"சுற்றுலா"}',     '{"travel","heritage","paryatan"}',    'active', 0),
  ('air',        '{"en":"Air Quality","hi":"वायु गुणवत्ता","ta":"காற்று தரம்"}', '{"pollution","smog","pradushan"}',   'active', 0)
on conflict (canonical_tag) do nothing;

-- ---------------------------------------------------------------------------
-- rate_limit_policies matrix
-- (updated_by placeholder — seed script must update with real super_admin uuid)
-- Using a deterministic placeholder UUID that seed script will replace.
-- ---------------------------------------------------------------------------
-- NOTE: These are inserted by the seed script (pnpm db:seed) after the
-- editorial@sevapremi.in profile exists. Migration creates the table only.
-- rate_limit_policies data is in packages/db/src/seed/editorial-problems.ts
