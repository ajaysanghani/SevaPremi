-- =============================================================================
-- P3.13 Slice 0 — Solution Marketplace IA foundations (DB)
-- Freeze waiver: ADR 015 (docs/adr/015-solution-marketplace-freeze-waiver.md)
--               approved 25 Jun 2026 by Ajay (founder). Scope: 5 new tables +
--               5 additive columns + blueprint_sections generalize — NOTHING beyond.
--               This migration ships ONLY the §5a additive columns + the
--               blueprint_card_view (§5d). The remaining objects land in later slices.
--
-- Additive only: ALTER TABLE … ADD COLUMN (defaults, no backfill) + CREATE VIEW.
-- HR1 (RLS-first) + v2 grant-coverage rule hold. The view is security_invoker so
-- it inherits the row-level visibility of content / solution_blueprint_details.
-- TEST only — Live applied via GitHub Actions workflow_dispatch.
-- =============================================================================

begin;

-- ---------------------------------------------------------------------------
-- §5a — additive card-rendering + social-proof columns on the blueprint detail
-- ---------------------------------------------------------------------------
alter table public.solution_blueprint_details
  add column if not exists tagline             text,
  add column if not exists cover_bucket        text,
  add column if not exists cover_key           text,
  add column if not exists cover_visibility    text
    check (cover_visibility is null or cover_visibility in ('public', 'private', 'pii')),
  add column if not exists action_circle_count integer not null default 0;

-- ---------------------------------------------------------------------------
-- §5d — blueprint_card_view: one row per PUBLISHED solution_blueprint, joining
-- the detail, the (optional) commerce listing, the author, the en title/summary,
-- and the denormalised counts — the single source the public gallery + marketplace
-- rails read to render a card. security_invoker = true: anon/authenticated see
-- exactly the rows content RLS would let them see (a moderation-hidden / private /
-- deleted blueprint never appears). It is scoped to workflow_state='active' so the
-- view is safe-by-construction for public discovery surfaces — no caller can leak a
-- draft/in_review/rejected/archived blueprint by forgetting a filter. Author/admin
-- surfaces that need other states query the base tables directly. i18n is en-only
-- for now (SUPPORTED_LOCALES = ['en']); the join keys on 'en' and revisits when
-- locales unfreeze. profiles/listing/i18n are LEFT JOINs so a public blueprint never
-- drops out because its author profile is private or it has no listing yet. Pricing
-- columns are exposed ONLY when the listing is status='active'; a draft/archived/absent
-- listing reads as listing_status='none' with null pricing, so the public gallery never
-- shows a price (or mis-classifies as "paid") for a blueprint that is not actually on sale.
-- ---------------------------------------------------------------------------
create or replace view public.blueprint_card_view
with (security_invoker = true) as
select
  c.id                              as content_id,
  c.slug,
  c.author_id,
  c.locality_id,
  c.category_id,
  c.created_at,
  c.like_count,
  c.save_count,
  c.share_count,
  c.comment_count,
  i.title,
  i.summary_md,
  d.tagline,
  d.cover_bucket,
  d.cover_key,
  d.cover_visibility,
  d.workflow_state,
  d.verified_at,
  (d.verified_at is not null)       as is_verified,
  d.adopted_count,
  d.action_circle_count,
  d.estimated_duration_days,
  d.estimated_cost_inr_min,
  d.estimated_cost_inr_max,
  p.username                        as author_username,
  case when l.status = 'active' then l.pricing_mode end   as pricing_mode,
  case when l.status = 'active' then l.price_paise end     as price_paise,
  case when l.status = 'active' then l.min_pwyw_paise end  as min_pwyw_paise,
  case when l.status = 'active' then 'active' else 'none' end as listing_status
from public.content c
  join public.solution_blueprint_details d on d.content_id = c.id
  left join public.content_i18n i on i.content_id = c.id and i.locale = 'en'
  left join public.blueprint_listings l on l.blueprint_content_id = c.id
  left join public.profiles p on p.id = c.author_id
where c.type = 'solution_blueprint'
  and d.workflow_state = 'active';

grant select on public.blueprint_card_view to anon, authenticated;

commit;
