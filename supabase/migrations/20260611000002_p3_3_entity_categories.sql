-- =============================================================================
-- P3.3 · Hub groundwork (2/5) · entity_categories accessory (ADR 009 · D1)
--
-- Forward-declared in the content-traits contract (§4) as the polymorphic
-- sibling of entity_tags — "additional cross-unit categories beyond primary".
-- Rule-7 [fwd] create. Gives circles/events/orgs/missions a category membership
-- without widening any unit table.
--
-- entity_type CHECK = the live entity_tags domain (see ADR 009 · D1 note): the
-- de-facto canonical polymorphic set, so categorisation joins exactly the rows
-- tagging does. RLS mirrors entity_tags.
-- Freeze waiver: ADR 009. HR1 (RLS-first) holds.
-- TEST first; Live via GitHub Actions workflow_dispatch.
-- =============================================================================

create table if not exists public.entity_categories (
  entity_type  text  not null
               check (entity_type in (
                 'content', 'action_circle', 'local_circle', 'event',
                 'stakeholder', 'profile', 'sevashop_listing',
                 'swavikas_track', 'swavikas_module', 'yatra',
                 'webinar', 'kendra', 'compass_corpus_item', 'micro_grant', 'mission'
               )),
  entity_id    uuid  not null,
  category_id  uuid  not null references public.categories (id) on delete cascade,
  added_by     uuid  not null,
  created_at   timestamptz not null default now(),
  primary key (entity_type, entity_id, category_id)
);

-- Indexes both directions (mirrors entity_tags): by category (hub "circles in
-- category X") and by entity (entity's category list).
create index if not exists entity_categories_category_idx
  on public.entity_categories (category_id);

create index if not exists entity_categories_entity_idx
  on public.entity_categories (entity_type, entity_id);

alter table public.entity_categories enable row level security;

-- Read: parent entity must be visible to the viewer (same gate as entity_tags).
create policy "entity_categories_select" on public.entity_categories
  for select using (public.auth_can_see(entity_type, entity_id));

-- Author (who can see the parent) or moderator may attach a category.
create policy "entity_categories_insert" on public.entity_categories
  for insert with check (
    added_by = auth.uid()
    and auth.uid() is not null
    and public.auth_can_see(entity_type, entity_id)
  );

-- Author or moderator may detach.
create policy "entity_categories_delete" on public.entity_categories
  for delete using (
    added_by = auth.uid()
    or public.can_moderate()
  );

-- Grants (v2-grants rule — mirrors entity_tags).
grant select         on public.entity_categories to anon, authenticated;
grant insert, delete on public.entity_categories to authenticated;
