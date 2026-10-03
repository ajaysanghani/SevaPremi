-- =============================================================================
-- P3.12 Slice 3 — blueprint_listings + blueprint_entitlements (pricing/gating)
-- ADR 014 Decisions A + D. Additive new tables → covered by ADR 014 freeze waiver.
--
-- New tables:
--   blueprint_listings    — pricing mode (free|fixed|pwyw), price snapshot, split
--                           percentages per ADR Decision D split algorithm.
--   blueprint_entitlements — buyer unlock records; grants read access to premium
--                           sections (Playbook / SOPs / Tools). Only grantable via
--                           service-role (checkout Slice 6, admin_grant). No client
--                           INSERT policy for authenticated role.
--
-- Updates blueprint_sections SELECT policy (drop + recreate) to open premium
-- sections when:
--   (a) the blueprint has an active free listing (pricing_mode='free'), OR
--   (b) the viewer holds a blueprint_entitlements row.
-- Prior access paths (author / verifier / moderator) are preserved exactly.
--
-- Split algorithm (ADR 014 Decision D, deterministic + coupled):
--   platform_pct = config default 30 (bounded 20..40)
--   ngo_pct      = designer-set, floor 10
--   designer_pct = 100 - platform_pct - ngo_pct, hard floor 40
--   Sum CHECK enforced at DB level.
-- =============================================================================

begin;

-- ---------------------------------------------------------------------------
-- blueprint_listings
-- ---------------------------------------------------------------------------
create table if not exists public.blueprint_listings (
  blueprint_content_id  uuid        primary key
                          references public.content (id) on delete cascade,
  pricing_mode          text        not null
                          check (pricing_mode in ('free', 'fixed', 'pwyw')),
  -- price_paise: required and positive when pricing_mode='fixed'
  price_paise           integer     check (price_paise is null or price_paise > 0),
  -- min_pwyw_paise: required and positive when pricing_mode='pwyw'
  min_pwyw_paise        integer     check (min_pwyw_paise is null or min_pwyw_paise > 0),
  -- Split percentages — all stored as a snapshot (never recomputed post-order).
  -- ngo_pct: designer-set, floor 10 (ADR Decision D)
  ngo_pct               integer     not null default 10
                          check (ngo_pct >= 10 and ngo_pct <= 50),
  -- platform_pct: platform config, bounded 20..40 (default 30)
  platform_pct          integer     not null default 30
                          check (platform_pct >= 20 and platform_pct <= 40),
  -- designer_pct: remainder, hard floor 40
  designer_pct          integer     not null default 60
                          check (designer_pct >= 40),
  -- Promo discount opt-in: discount applies to designer rupee share only (ADR Decision D)
  promo_opt_in          boolean     not null default false,
  status                text        not null default 'draft'
                          check (status in ('draft', 'active', 'archived')),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  -- Coupled split: must sum to 100 (ADR Decision D algorithm)
  constraint blueprint_listings_pct_sum
    check (ngo_pct + platform_pct + designer_pct = 100),
  -- Fixed pricing requires a positive price
  constraint blueprint_listings_fixed_needs_price
    check (pricing_mode != 'fixed' or (price_paise is not null and price_paise > 0)),
  -- PWYW requires a positive floor (free ≠ PWYW-at-zero; ADR Decision D)
  constraint blueprint_listings_pwyw_needs_floor
    check (pricing_mode != 'pwyw' or (min_pwyw_paise is not null and min_pwyw_paise > 0))
);

create index if not exists blueprint_listings_status_mode_idx
  on public.blueprint_listings (status, pricing_mode)
  where status = 'active';

create trigger set_blueprint_listings_updated_at
  before update on public.blueprint_listings
  for each row execute function public.set_updated_at();

alter table public.blueprint_listings enable row level security;

-- SELECT: active listings are publicly visible; author and moderators see all statuses
create policy "blueprint_listings_select" on public.blueprint_listings
  for select using (
    status = 'active'
    or exists (
      select 1 from public.content c
      where c.id = blueprint_content_id
        and (c.author_id = auth.uid() or public.can_moderate())
    )
    or public.is_verifier()
  );

-- INSERT / UPDATE: only the blueprint author or a moderator
create policy "blueprint_listings_insert" on public.blueprint_listings
  for insert with check (
    exists (
      select 1 from public.content c
      where c.id = blueprint_content_id and c.author_id = auth.uid()
    )
    or public.can_moderate()
  );

create policy "blueprint_listings_update" on public.blueprint_listings
  for update using (
    exists (
      select 1 from public.content c
      where c.id = blueprint_content_id and c.author_id = auth.uid()
    )
    or public.can_moderate()
  );

-- ---------------------------------------------------------------------------
-- blueprint_entitlements
-- ---------------------------------------------------------------------------
create table if not exists public.blueprint_entitlements (
  id                    uuid        primary key default gen_random_uuid(),
  buyer_id              uuid        not null
                          references public.profiles (id) on delete cascade,
  blueprint_content_id  uuid        not null
                          references public.content (id) on delete cascade,
  -- source: how this entitlement was granted
  source                text        not null default 'purchase'
                          check (source in ('purchase', 'admin_grant')),
  granted_at            timestamptz not null default now(),
  unique (buyer_id, blueprint_content_id)
);

create index if not exists blueprint_entitlements_buyer_idx
  on public.blueprint_entitlements (buyer_id);

create index if not exists blueprint_entitlements_content_idx
  on public.blueprint_entitlements (blueprint_content_id);

alter table public.blueprint_entitlements enable row level security;

-- SELECT: buyer sees their own; blueprint author and moderators see all
create policy "blueprint_entitlements_select" on public.blueprint_entitlements
  for select using (
    buyer_id = auth.uid()
    or exists (
      select 1 from public.content c
      where c.id = blueprint_content_id and c.author_id = auth.uid()
    )
    or public.can_moderate()
  );

-- No INSERT/UPDATE/DELETE policy for authenticated role: entitlements are
-- granted exclusively via service-role (checkout Slice 6, admin_grant paths).
-- This is the Hard Rule 3 enforcement point: no client/agent direct write to the
-- entitlements table. A missing INSERT policy means authenticated users get
-- INSUFFICIENT PRIVILEGE (42501) if they try to insert directly.

-- ---------------------------------------------------------------------------
-- Update blueprint_sections SELECT policy (Slice 2 → Slice 3)
--
-- Opens premium sections when:
--   (a) an active free listing exists for the blueprint, OR
--   (b) the viewer holds an entitlement row.
-- Prior paths (free section visibility, author, verifier/moderator) are preserved.
-- ---------------------------------------------------------------------------
drop policy if exists "blueprint_sections_select" on public.blueprint_sections;

create policy "blueprint_sections_select" on public.blueprint_sections
  for select using (
    -- Free sections follow the parent blueprint's visibility (auth_can_see gate)
    (is_premium = false and public.auth_can_see('content', blueprint_content_id))
    -- Author always sees all their own sections (including premium unpublished ones)
    or exists (
      select 1 from public.content c
      where c.id = blueprint_content_id
        and (c.author_id = auth.uid() or public.can_moderate())
    )
    -- Verifiers and editorial always see all sections (needed for review workflow)
    or public.is_verifier()
    -- Premium gate: open when the blueprint has an active free listing
    -- OR the viewer holds a paid entitlement
    or (
      is_premium = true
      and public.auth_can_see('content', blueprint_content_id)
      and (
        -- Active free listing → no paywall for premium sections
        exists (
          select 1 from public.blueprint_listings bl
          where bl.blueprint_content_id = blueprint_sections.blueprint_content_id
            and bl.pricing_mode = 'free'
            and bl.status = 'active'
        )
        -- Paid entitlement held by this viewer
        or exists (
          select 1 from public.blueprint_entitlements be
          where be.blueprint_content_id = blueprint_sections.blueprint_content_id
            and be.buyer_id = auth.uid()
        )
      )
    )
  );

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
-- blueprint_listings: publicly readable (price info on detail page); author can
-- create/update their own listing (RLS enforces the author FK check)
grant select on public.blueprint_listings to anon, authenticated;
grant insert, update on public.blueprint_listings to authenticated;

-- blueprint_entitlements: no anon access; authenticated buyers read their own
-- (RLS enforces buyer_id = auth.uid()); NO INSERT to authenticated (service-role only)
grant select on public.blueprint_entitlements to authenticated;

commit;
