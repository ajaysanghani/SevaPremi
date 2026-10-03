-- P3.11 · ADR 013 — Circle Formats: one format, many localities
-- Adds the `circle_formats` catalog (the "movie") and wires the existing
-- `local_circles` (the "theatre") + `local_circle_meetups` (the "showtime")
-- into a Format → Chapter → Session model shared by SevaMilan + SwaVikas.
--
-- Additive only (freeze waiver per ADR 013): one new table + nullable columns.
-- No table dropped, no CHECK widened.

-- ---------------------------------------------------------------------------
-- 1. circle_formats — the curated, admin-governed catalog
-- ---------------------------------------------------------------------------
create table if not exists public.circle_formats (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique,
  unit           text not null check (unit in ('sevamilan', 'swavikas')),
  name           text not null,
  tagline        text,
  description_md  text,
  icon           text,                                  -- lucide-react icon name
  help_slug      text,                                  -- HelpAnchor article (pilot: optional)
  sort_order     integer not null default 0,
  status         text not null default 'active'
                 check (status in ('draft', 'active', 'archived')),
  pricing_model  text not null default 'free'
                 check (pricing_model in ('free', 'pwyw', 'fixed')),
  created_by     uuid not null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz
);

create index if not exists circle_formats_unit_status_idx
  on public.circle_formats (unit, status, sort_order);

create trigger set_circle_formats_updated_at
  before update on public.circle_formats
  for each row execute function public.set_updated_at();

alter table public.circle_formats enable row level security;

-- Public reads active, non-deleted formats; moderators see everything.
create policy "circle_formats_select" on public.circle_formats
  for select using (
    (status = 'active' and deleted_at is null)
    or public.can_moderate()
  );

-- Catalog is admin-governed: only moderators may author / edit / remove.
create policy "circle_formats_insert" on public.circle_formats
  for insert with check (
    created_by = auth.uid()
    and public.can_moderate()
  );

create policy "circle_formats_update" on public.circle_formats
  for update using (public.can_moderate());

create policy "circle_formats_delete" on public.circle_formats
  for delete using (public.can_moderate());

grant select         on public.circle_formats to anon, authenticated;
grant insert, update, delete on public.circle_formats to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Chapter layer — tie a standing local circle to a format
-- ---------------------------------------------------------------------------
alter table public.local_circles
  add column if not exists format_id uuid references public.circle_formats (id) on delete set null;

create index if not exists local_circles_format_idx
  on public.local_circles (format_id);

-- ---------------------------------------------------------------------------
-- 3. Pricing provision (ADR 013 D4) — default FREE everywhere.
--    Columns ship now so PWYW / offline collection can switch on later
--    without another freeze-waiver migration. Resolution: session → chapter → format.
-- ---------------------------------------------------------------------------
alter table public.local_circles
  add column if not exists pricing_model text
    check (pricing_model is null or pricing_model in ('free', 'pwyw', 'fixed'));

alter table public.local_circle_meetups
  add column if not exists pricing_model text
    check (pricing_model is null or pricing_model in ('free', 'pwyw', 'fixed'));

alter table public.local_circle_meetups
  add column if not exists suggested_amount_paise integer
    check (suggested_amount_paise is null or suggested_amount_paise >= 0);

alter table public.local_circle_meetups
  add column if not exists fixed_amount_paise integer
    check (fixed_amount_paise is null or fixed_amount_paise >= 0);

alter table public.local_circle_meetups
  add column if not exists collection_mode text not null default 'none'
    check (collection_mode in ('none', 'online', 'offline'));
