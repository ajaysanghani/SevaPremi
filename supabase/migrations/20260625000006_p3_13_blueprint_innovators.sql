-- =============================================================================
-- P3.13 Slice 8 — blueprint_innovators ("powered by" innovator credit)
-- Additive new table → ADR 015 freeze waiver (Solution Marketplace umbrella).
--
-- Each row credits one innovator (a member with a LISTED innovator facet) as the
-- technology/venture behind a Solution Blueprint. Curated by the blueprint author,
-- exactly like blueprint_ngo_options (P3.12 Slice 4) — same author-only INSERT, same
-- public SELECT keyed on blueprint visibility. The difference: the eligible target
-- is a profile with profile_facets(facet_kind='innovator', status='listed'), not a
-- verified NGO stakeholder.
--
-- INSERT RLS enforces two DB-level invariants:
--   1. Caller is the blueprint's content.author_id.
--   2. Target profile has a listed innovator facet (opted into public marketplace).
-- This keeps non-innovators and un-listed profiles out of the credit list.
-- =============================================================================

begin;

create table if not exists public.blueprint_innovators (
  blueprint_content_id  uuid        not null
                          references public.content (id) on delete cascade,
  innovator_profile_id  uuid        not null
                          references public.profiles (id) on delete cascade,
  added_by              uuid        not null
                          references public.profiles (id),
  added_at              timestamptz not null default now(),
  primary key (blueprint_content_id, innovator_profile_id)
);

create index if not exists blueprint_innovators_content_idx
  on public.blueprint_innovators (blueprint_content_id);

create index if not exists blueprint_innovators_profile_idx
  on public.blueprint_innovators (innovator_profile_id);

alter table public.blueprint_innovators enable row level security;

-- SELECT: publicly visible when the parent blueprint is visible (auth_can_see
-- checks visibility + moderation_state, consistent with blueprint_ngo_options).
create policy "blueprint_innovators_select" on public.blueprint_innovators
  for select using (
    public.auth_can_see('content', blueprint_content_id)
  );

-- INSERT: author only; target must have a listed innovator facet.
create policy "blueprint_innovators_insert" on public.blueprint_innovators
  for insert with check (
    added_by = auth.uid()
    and exists (
      select 1 from public.content c
      where c.id = blueprint_content_id and c.author_id = auth.uid()
    )
    and exists (
      select 1 from public.profile_facets pf
      where pf.profile_id = innovator_profile_id
        and pf.facet_kind = 'innovator'
        and pf.status = 'listed'
    )
  );

-- DELETE: author or moderator (no client UPDATE path; add/remove is the flow).
create policy "blueprint_innovators_delete" on public.blueprint_innovators
  for delete using (
    added_by = auth.uid()
    or public.can_moderate()
  );

-- Grants
-- blueprint_innovators: publicly readable ("powered by" credit shown on the
-- blueprint detail); authenticated authors add/remove their own (RLS enforces).
grant select on public.blueprint_innovators to anon, authenticated;
grant insert, delete on public.blueprint_innovators to authenticated;

commit;
