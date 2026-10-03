# Advertisements

## Purpose

Sponsor slots on the platform — placed by mission-aligned orgs (NGOs, CSR sponsors, ethical brands). **Admin-managed only at launch**; no self-serve. Goal: surface relevant partners without a generic ad-tech footprint.

## Personas served & primary CTA

- Reader / Visitor → Sees ad slots inline
- Sponsor (org) → Requests sponsorship via email → editorial manually places
- Operating team → `/admin/ads` for slot CRUD, schedule, billing

## Public surface

- No new public route. Ad slots render inline within existing surfaces:
  - Locality hub (locality-relevant sponsors)
  - Mission detail (mission-aligned sponsors)
  - Story detail (cause-aligned sponsors)
  - Newsletter footer

## Admin surface

- `/admin/ads` (roles: `unit_admin_ads`, `super_admin`, `editorial`)
- Tabs: Active slots · Scheduled · Sponsors · Billing log

## Tables (v2 — likely cluster 19 or cluster 22)

- `ad_slots`, `ad_campaigns`, `ad_placements`, `ad_billings` — to confirm cluster placement during P3.3 schema review
- See [db-v2/tables.md](../db-v2/tables.md)

## Contract

- **No tracking pixels, no third-party JS, no remarketing.** Slots are static HTML rendered by SevaPremi from `ad_campaigns` content.
- Sponsors must be SevaPremi-aligned (no extractive industries, no political ads, no betting / alcohol / tobacco). Editorial vets every campaign.
- Pricing: ₹2,000–₹20,000/month per slot depending on visibility. Paid via Razorpay to SevaPremi.

## Revenue model

- Direct sponsorship fee, monthly recurring or one-off.
- 100% to SevaPremi (no commission split).

## Key journeys

- Internal: editorial creates campaign → places in slot → reports to sponsor monthly.

## Vertical-slice acceptance

- [ ] `/admin/ads` slot + campaign CRUD
- [ ] Slot rendering on locality / mission / story pages
- [ ] Billing log
- [ ] Editorial approval gate (sponsor + creative)
- [ ] Happy-path test (sponsor inquiry → approve → place → render → bill → archive)
- [ ] RLS: only editorial + super_admin can mutate; ad_billings visible to super_admin only
- [ ] Help articles: `/help/sponsor-on-sevapremi` (public-facing inquiry form)

## Open question

- Self-serve sponsor flow — deferred until 50+ orgs have asked. Manual placement scales fine to that point.
