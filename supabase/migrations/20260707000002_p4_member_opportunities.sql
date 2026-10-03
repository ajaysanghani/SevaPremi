-- =============================================================================
-- P4 Slice G — member_opportunities (per-item "opportunities sought" asks)
-- Freeze waiver: ADR 019 (docs/adr/019-member-opportunities.md) — one new
-- additive table (Class A).
--
-- One row per (profile_id, seeking_kind): a member's own ask ("I'm looking
-- for a co-founder / mentor / funding…") with a bounded free-text description.
-- Items need per-row CRUD, per-row visibility, and a /members?seeking=
-- discovery filter — which is why this is a table, not a jsonb sub-object of
-- the purpose facet (ADR 018). seeking_kind names what the member SEEKS; the
-- description carries the specifics. Never feeds persona derivation (ADR 008).
--
-- RLS: public SELECT only when visibility='public' AND status='active'
-- ('fulfilled' rows are the owner's own record, not a public surface);
-- INSERT owner only (self-declared — deliberately no editorial on-behalf);
-- UPDATE/DELETE owner OR editorial (moderation can unlist an abusive ask).
-- Privacy-first: visibility defaults to 'private', so an untouched save
-- publishes nothing. HR1 + the v2 grant-coverage rule hold.
-- TEST only — Live applied via GitHub Actions workflow_dispatch.
-- =============================================================================

begin;

create table if not exists public.member_opportunities (
  profile_id   uuid not null references public.profiles (id) on delete cascade,
  seeking_kind text not null check (
    seeking_kind in ('co_founder', 'mentor', 'volunteer', 'intern', 'employment', 'funding', 'collaborator')
  ),
  description  text not null check (
    char_length(btrim(description)) >= 1 and char_length(description) <= 500
  ),
  status       text not null default 'active' check (status in ('active', 'fulfilled')),
  visibility   text not null default 'private' check (visibility in ('public', 'private')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (profile_id, seeking_kind)
);

-- Serves /members?seeking=<kind>: only publicly discoverable rows, newest first.
create index if not exists member_opportunities_discovery_idx
  on public.member_opportunities (seeking_kind, created_at desc)
  where visibility = 'public' and status = 'active';

create trigger set_member_opportunities_updated_at
  before update on public.member_opportunities
  for each row execute function public.set_updated_at();

alter table public.member_opportunities enable row level security;

-- SELECT: the public sees active public asks; the owner sees all their rows
-- (private drafts + fulfilled records); editorial sees everything for moderation.
create policy "member_opportunities_select" on public.member_opportunities
  for select using (
    (visibility = 'public' and status = 'active')
    or profile_id = auth.uid()
    or public.can_moderate()
  );

-- INSERT: owner only. Asks are self-declared; no editorial create-on-behalf.
create policy "member_opportunities_insert" on public.member_opportunities
  for insert with check (profile_id = auth.uid());

-- UPDATE: owner or editorial (non-owner edits are moderation actions).
create policy "member_opportunities_update" on public.member_opportunities
  for update using (
    profile_id = auth.uid() or public.can_moderate()
  );

-- DELETE: owner or editorial.
create policy "member_opportunities_delete" on public.member_opportunities
  for delete using (
    profile_id = auth.uid() or public.can_moderate()
  );

grant select on public.member_opportunities to anon, authenticated;
grant insert, update, delete on public.member_opportunities to authenticated;

commit;
