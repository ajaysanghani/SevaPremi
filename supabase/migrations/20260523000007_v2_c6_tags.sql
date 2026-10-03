-- =============================================================================
-- v2 Schema-Freeze Cutover · Cluster 6 · Tags & categories
-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
--
-- Tables: tags, tags_i18n, entity_tags, categories, categories_i18n, category_meta
-- =============================================================================

-- HR7 clean-slate: drop P1 category_meta (P1 PK is 'category text'; v2 PK is
-- 'category_id uuid REFERENCES categories(id)' — incompatible schemas).
drop table if exists public.category_meta cascade;

-- ---------------------------------------------------------------------------
-- tags (uuid-PK version of v1 tag_registry)
-- ---------------------------------------------------------------------------
create table if not exists public.tags (
  id             uuid  primary key default gen_random_uuid(),
  canonical_tag  text  not null unique,
  aliases        text[] not null default '{}',
  category       text,
  status         text  not null default 'suggested'
                 check (status in ('suggested', 'approved', 'deprecated', 'replaced')),
  replaces_with  text  references public.tags (canonical_tag) on delete set null,
  usage_count    integer not null default 0,
  approved_by    uuid,
  approved_at    timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists tags_canonical_idx on public.tags (canonical_tag);
create index if not exists tags_status_idx on public.tags (status);

create trigger set_tags_updated_at
  before update on public.tags
  for each row execute function public.set_updated_at();

alter table public.tags enable row level security;

create policy "tags_select" on public.tags
  for select using (true);

create policy "tags_insert" on public.tags
  for insert with check (auth.uid() is not null);

create policy "tags_update" on public.tags
  for update using (public.can_moderate());

-- ---------------------------------------------------------------------------
-- tags_i18n
-- ---------------------------------------------------------------------------
create table if not exists public.tags_i18n (
  tag_id      uuid  not null references public.tags (id) on delete cascade,
  locale      text  not null,
  label       text  not null,
  source      text  not null default 'human'
              check (source in ('human', 'machine')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (tag_id, locale)
);

create trigger set_tags_i18n_updated_at
  before update on public.tags_i18n
  for each row execute function public.set_updated_at();

alter table public.tags_i18n enable row level security;

create policy "tags_i18n_select" on public.tags_i18n
  for select using (true);

create policy "tags_i18n_insert" on public.tags_i18n
  for insert with check (public.can_moderate());

create policy "tags_i18n_update" on public.tags_i18n
  for update using (public.can_moderate());

-- ---------------------------------------------------------------------------
-- entity_tags — source of truth for all tagging (triggers maintain tags_cache)
-- ---------------------------------------------------------------------------
create table if not exists public.entity_tags (
  entity_type  text  not null
               check (entity_type in (
                 'content', 'action_circle', 'local_circle', 'event',
                 'stakeholder', 'profile', 'sevashop_listing',
                 'SwaVikas_track', 'SwaVikas_module', 'yatra',
                 'webinar', 'kendra', 'compass_corpus_item', 'micro_grant'
               )),
  entity_id    uuid  not null,
  tag_id       uuid  not null references public.tags (id) on delete cascade,
  added_by     uuid  not null,
  created_at   timestamptz not null default now(),
  primary key (entity_type, entity_id, tag_id)
);

-- Per-entity-type partial indexes (CLAUDE.md §: polymorphic attachment optimisation)
create index if not exists entity_tags_tag_idx
  on public.entity_tags (tag_id);

create index if not exists entity_tags_entity_idx
  on public.entity_tags (entity_type, entity_id);

create index if not exists entity_tags_content_idx
  on public.entity_tags (entity_id) where entity_type = 'content';

create index if not exists entity_tags_action_circle_idx
  on public.entity_tags (entity_id) where entity_type = 'action_circle';

alter table public.entity_tags enable row level security;

-- Read: check parent visibility via auth_can_see
create policy "entity_tags_select" on public.entity_tags
  for select using (public.auth_can_see(entity_type, entity_id));

-- Author or moderator can add tags
create policy "entity_tags_insert" on public.entity_tags
  for insert with check (
    added_by = auth.uid()
    and auth.uid() is not null
    and public.auth_can_see(entity_type, entity_id)
  );

-- Moderator can remove tags
create policy "entity_tags_delete" on public.entity_tags
  for delete using (
    added_by = auth.uid()
    or public.can_moderate()
  );

-- ---------------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id             uuid    primary key default gen_random_uuid(),
  slug           text    not null unique,
  parent_id      uuid    references public.categories (id) on delete restrict,
  label          text    not null,
  icon           text,
  sensitive      boolean not null default false,
  display_order  integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists categories_slug_idx on public.categories (slug);
create index if not exists categories_parent_idx on public.categories (parent_id);

create trigger set_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

alter table public.categories enable row level security;

create policy "categories_select" on public.categories
  for select using (true);

create policy "categories_insert" on public.categories
  for insert with check (public.can_moderate());

create policy "categories_update" on public.categories
  for update using (public.can_moderate());

-- ---------------------------------------------------------------------------
-- categories_i18n
-- ---------------------------------------------------------------------------
create table if not exists public.categories_i18n (
  category_id  uuid  not null references public.categories (id) on delete cascade,
  locale       text  not null,
  label        text  not null,
  source       text  not null default 'human'
               check (source in ('human', 'machine')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (category_id, locale)
);

create trigger set_categories_i18n_updated_at
  before update on public.categories_i18n
  for each row execute function public.set_updated_at();

alter table public.categories_i18n enable row level security;

create policy "categories_i18n_select" on public.categories_i18n
  for select using (true);

create policy "categories_i18n_insert" on public.categories_i18n
  for insert with check (public.can_moderate());

create policy "categories_i18n_update" on public.categories_i18n
  for update using (public.can_moderate());

-- ---------------------------------------------------------------------------
-- category_meta
-- ---------------------------------------------------------------------------
create table if not exists public.category_meta (
  category_id  uuid    primary key references public.categories (id) on delete cascade,
  sensitive    boolean not null default false,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger set_category_meta_updated_at
  before update on public.category_meta
  for each row execute function public.set_updated_at();

alter table public.category_meta enable row level security;

create policy "category_meta_select" on public.category_meta
  for select using (true);

create policy "category_meta_insert" on public.category_meta
  for insert with check (public.can_moderate());

create policy "category_meta_update" on public.category_meta
  for update using (public.can_moderate());
