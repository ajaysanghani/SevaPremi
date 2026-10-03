-- =============================================================================
-- P3.13 Slice 6 — profile_facets (one table, opt-in member facets: expert / innovator)
-- Freeze waiver: ADR 015 (docs/adr/015-solution-marketplace-freeze-waiver.md).
--
-- One row per (profile_id, facet_kind). Typed envelope columns (status, featured,
-- headline, summary_md, tags[], links) are queried/RLS'd; facet-specific long-tail
-- lives in `data jsonb` (Zod discriminated-union on facet_kind, validated app-side).
-- Mirrors the stakeholders (kind + jsonb) idiom — for people. New facet kinds cost a
-- CHECK value + a Zod variant + a route (no migration). Additive (new table) → SAFE.
--
-- RLS: public SELECT when status='listed' (else owner/editorial); INSERT owner or
-- editorial; UPDATE/DELETE owner OR editorial (non-owner edits → audit_log, written
-- app-side in the server action, reusing the P3.1 Slice 2b pattern). `featured` is
-- editorial-only — enforced by a BEFORE UPDATE guard so a listed member can't
-- self-promote via a direct write. HR1 + the v2 grant-coverage rule hold.
-- TEST only — Live applied via GitHub Actions workflow_dispatch.
-- =============================================================================

begin;

create table if not exists public.profile_facets (
  profile_id    uuid    not null references public.profiles (id) on delete cascade,
  facet_kind    text    not null check (facet_kind in ('expert', 'innovator')),
  status        text    not null default 'draft' check (status in ('draft', 'listed', 'hidden')),
  featured      boolean not null default false,
  headline      text,
  summary_md    text,
  tags          text[]  not null default '{}',
  links         jsonb   not null default '{}'::jsonb,
  data          jsonb   not null default '{}'::jsonb,
  sort_position integer not null default 0,
  created_by    uuid    not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (profile_id, facet_kind)
);

create index if not exists profile_facets_kind_status_featured_idx
  on public.profile_facets (facet_kind, status, featured);
create index if not exists profile_facets_tags_gin
  on public.profile_facets using gin (tags);

create trigger set_profile_facets_updated_at
  before update on public.profile_facets
  for each row execute function public.set_updated_at();

-- `featured` is editorial curation only: reject a non-moderator flipping it (e.g. a
-- listed member trying to self-feature via a direct UPDATE the row-RLS would allow).
create or replace function public.guard_profile_facet_featured()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.featured is distinct from old.featured and not public.can_moderate() then
    raise exception 'profile_facets.featured is editorial-only';
  end if;
  return new;
end;
$$;

create trigger guard_profile_facet_featured
  before update on public.profile_facets
  for each row execute function public.guard_profile_facet_featured();

alter table public.profile_facets enable row level security;

-- SELECT: public when listed; otherwise owner or editorial.
-- NOTE: RLS is row-level, not column-level. `created_by` can be an editorial uuid
-- (when staff create a facet on a member's behalf), so public directory reads
-- (/solution-experts, /solution-innovators) MUST project explicit columns and never
-- select created_by. Showcase columns themselves carry no PII.
create policy "profile_facets_select" on public.profile_facets
  for select using (
    status = 'listed'
    or profile_id = auth.uid()
    or public.can_moderate()
  );

-- INSERT: a member creates their OWN facet row, or editorial creates on their behalf.
create policy "profile_facets_insert" on public.profile_facets
  for insert with check (
    (profile_id = auth.uid() and created_by = auth.uid())
    or public.can_moderate()
  );

-- UPDATE: owner OR editorial (edit-any-profile). `featured` change is further gated by
-- the guard trigger above; non-owner edits are audit-logged app-side.
create policy "profile_facets_update" on public.profile_facets
  for update using (
    profile_id = auth.uid() or public.can_moderate()
  );

-- DELETE: owner or editorial.
create policy "profile_facets_delete" on public.profile_facets
  for delete using (
    profile_id = auth.uid() or public.can_moderate()
  );

grant select         on public.profile_facets to anon, authenticated;
grant insert, update, delete on public.profile_facets to authenticated;

commit;
