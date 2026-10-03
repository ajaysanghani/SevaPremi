-- =============================================================================
-- P4 Slice H — portfolio_items (self-curated evidence of work)
-- Freeze waiver: ADR 020 (docs/adr/020-portfolio-items.md) — one new
-- additive table (Class A).
--
-- One row per item: a member's own project/article/video/talk/research/
-- award/certification with a title and optional description/link/date.
-- Unlike member_opportunities (one ask per kind, PK profile+kind), a
-- portfolio holds MANY items per kind, so rows carry their own uuid PK and a
-- BEFORE INSERT trigger caps a member at 20 items — the same bound the
-- purpose facet applies to its arrays (ADR 018).
--
-- RLS: public SELECT only when visibility='public'; INSERT owner only
-- (self-curated — deliberately no editorial on-behalf); UPDATE/DELETE owner
-- OR editorial (moderation can unlist an abusive item). No status lifecycle —
-- withdrawal is DELETE, pausing is visibility='private'. Privacy-first:
-- visibility defaults to 'private', so an untouched save publishes nothing.
-- HR1 + the v2 grant-coverage rule hold.
-- TEST only — Live applied via GitHub Actions workflow_dispatch.
-- =============================================================================

begin;

create table if not exists public.portfolio_items (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid not null references public.profiles (id) on delete cascade,
  kind         text not null check (
    kind in ('project', 'article', 'video', 'talk', 'research', 'award', 'certification')
  ),
  title        text not null check (
    char_length(btrim(title)) >= 1 and char_length(title) <= 120
  ),
  description  text check (
    description is null
    or (char_length(btrim(description)) >= 1 and char_length(description) <= 500)
  ),
  url          text check (
    url is null or (url ~ '^https?://' and char_length(url) <= 500)
  ),
  happened_on  date,
  visibility   text not null default 'private' check (visibility in ('public', 'private')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Serves the per-profile fetch on /u/[username]: dated items newest first,
-- undated items after them by recency.
create index if not exists portfolio_items_profile_idx
  on public.portfolio_items (profile_id, happened_on desc nulls last, created_at desc);

create trigger set_portfolio_items_updated_at
  before update on public.portfolio_items
  for each row execute function public.set_updated_at();

-- Anti-abuse bound, not an invariant: 20 items per member. Runs with invoker
-- rights — INSERT is owner-only (RLS below), and the owner's SELECT policy
-- sees all their own rows, so the count is complete. A concurrent-insert race
-- can overshoot by a row; acceptable for a soft cap.
create or replace function public.enforce_portfolio_items_cap()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.portfolio_items where profile_id = new.profile_id) >= 20 then
    raise exception 'portfolio is limited to 20 items'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger enforce_portfolio_items_cap
  before insert on public.portfolio_items
  for each row execute function public.enforce_portfolio_items_cap();

alter table public.portfolio_items enable row level security;

-- SELECT: the public sees public items; the owner sees all their rows
-- (private drafts); editorial sees everything for moderation.
create policy "portfolio_items_select" on public.portfolio_items
  for select using (
    visibility = 'public'
    or profile_id = auth.uid()
    or public.can_moderate()
  );

-- INSERT: owner only. Portfolio is self-curated; no editorial create-on-behalf.
create policy "portfolio_items_insert" on public.portfolio_items
  for insert with check (profile_id = auth.uid());

-- UPDATE: owner or editorial (non-owner edits are moderation actions).
create policy "portfolio_items_update" on public.portfolio_items
  for update using (
    profile_id = auth.uid() or public.can_moderate()
  );

-- DELETE: owner or editorial.
create policy "portfolio_items_delete" on public.portfolio_items
  for delete using (
    profile_id = auth.uid() or public.can_moderate()
  );

grant select on public.portfolio_items to anon, authenticated;
grant insert, update, delete on public.portfolio_items to authenticated;

commit;
