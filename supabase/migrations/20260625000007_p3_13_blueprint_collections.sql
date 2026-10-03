-- =============================================================================
-- P3.13 Slice 9 — blueprint_collections (+ items): curated marketplace bundles
-- Freeze waiver: ADR 015 (docs/adr/015-solution-marketplace-freeze-waiver.md).
--
-- An editorial-curated bundle of Solution Blueprints (e.g. "Monsoon-ready
-- localities", "First 90 days of a new Action Circle"). Public read when active;
-- only editorial (can_moderate) curates. Items are an ordered M:N to content.
-- Additive (two new tables) → SAFE. TEST only — Live via workflow_dispatch.
-- =============================================================================

begin;

create table if not exists public.blueprint_collections (
  id                uuid        primary key default gen_random_uuid(),
  slug              text        not null unique,
  title             text        not null,
  description_md    text,
  cover_bucket      text,
  cover_key         text,
  cover_visibility  text,
  curated_by        uuid        not null references public.profiles (id),
  status            text        not null default 'draft'
                      check (status in ('draft', 'active', 'archived')),
  position          integer     not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists blueprint_collections_status_position_idx
  on public.blueprint_collections (status, position);

create trigger set_blueprint_collections_updated_at
  before update on public.blueprint_collections
  for each row execute function public.set_updated_at();

create table if not exists public.blueprint_collection_items (
  collection_id         uuid        not null
                          references public.blueprint_collections (id) on delete cascade,
  blueprint_content_id  uuid        not null
                          references public.content (id) on delete cascade,
  position              integer     not null default 0,
  added_by              uuid        not null references public.profiles (id),
  added_at              timestamptz not null default now(),
  primary key (collection_id, blueprint_content_id)
);

create index if not exists blueprint_collection_items_collection_idx
  on public.blueprint_collection_items (collection_id, position);

alter table public.blueprint_collections enable row level security;
alter table public.blueprint_collection_items enable row level security;

-- collections: public read when active; editorial (can_moderate) full write.
create policy "blueprint_collections_select" on public.blueprint_collections
  for select using (status = 'active' or public.can_moderate());
create policy "blueprint_collections_insert" on public.blueprint_collections
  for insert with check (public.can_moderate());
create policy "blueprint_collections_update" on public.blueprint_collections
  for update using (public.can_moderate()) with check (public.can_moderate());
create policy "blueprint_collections_delete" on public.blueprint_collections
  for delete using (public.can_moderate());

-- items: inherit the parent collection's visibility; editorial write.
create policy "blueprint_collection_items_select" on public.blueprint_collection_items
  for select using (
    exists (
      select 1 from public.blueprint_collections c
      where c.id = collection_id and (c.status = 'active' or public.can_moderate())
    )
  );
create policy "blueprint_collection_items_insert" on public.blueprint_collection_items
  for insert with check (public.can_moderate());
create policy "blueprint_collection_items_update" on public.blueprint_collection_items
  for update using (public.can_moderate()) with check (public.can_moderate());
create policy "blueprint_collection_items_delete" on public.blueprint_collection_items
  for delete using (public.can_moderate());

-- Grants — publicly readable (active collections render on the marketplace);
-- authenticated editorial curates (RLS enforces can_moderate).
grant select on public.blueprint_collections to anon, authenticated;
grant insert, update, delete on public.blueprint_collections to authenticated;
grant select on public.blueprint_collection_items to anon, authenticated;
grant insert, update, delete on public.blueprint_collection_items to authenticated;

commit;
