# SevaPremi Membership

## Purpose

The paid tier of the platform. ₹365/year ("a rupee a day") membership that unlocks: digest preferences, member-only events, priority help, certificate badge on profile, voting in council elections (Phase 2+), and revenue-share on affiliate invites.

## Personas served & primary CTA

- Concerned Citizen → "Become a SevaPremi" (subscribe)
- Activist / Volunteer → "Unlock member tools" (subscribe)
- Member (existing) → "Renew" / "Update preferences"
- Operating team → `/admin/membership` for refunds, comps, audit

## Public surface

- `/be-a-sevapremi` — landing funnel (P2.7, shipped)
- `/membership` — pricing + benefits matrix
- `/membership/checkout` — Razorpay flow
- `/membership/me` — card + expiry + renewal
- `/membership/affiliate` — invite link + points balance

## Admin surface

- `/admin/membership` (roles: `unit_admin_membership`, `super_admin`, `steward`)
- Tabs: Members · Refunds · Comps · Affiliate ledger · Audit

## Tables (v2 cluster 17 + 23)

- `wallets`, `transactions`, `points_ledger`, `webhook_events` (cluster 17)
- `affiliate_referrals` (cluster 23)
- `profiles.membership_active_until` (computed view)

See [db-v2/tables.md](../db-v2/tables.md).

## Revenue model

- ₹365/year primary tier (auto-renew opt-in)
- ₹1825/5-year prepaid (10% off)
- ₹0 lifetime for editorial + founding team (comp grant)
- Affiliate: inviter gets `system_config.invite.accept.points` (default 10) on accept

## Key journeys

- B1 (join), F2 (set CSR criteria — for funder-members) — see [journeys.md](../journeys.md)

## Vertical-slice acceptance

- [ ] `/membership` public listing
- [ ] `/membership/checkout` Razorpay flow (test → live)
- [ ] `/membership/me` card + renewal
- [ ] `/admin/membership` operator view
- [ ] Happy-path test (subscribe → expire → renew)
- [ ] RLS: non-member cannot read `wallets.*` rows belonging to others
- [ ] Help articles: `/help/membership`, `/help/affiliate-invites`
