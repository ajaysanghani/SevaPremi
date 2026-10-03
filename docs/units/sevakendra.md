# SevaKendra

## Purpose

Hyperlocal physical hubs — **dark stores for local product distribution** (Khadi, organic, artisan, locality-specific). Each Kendra is operated by a Saathi or local org, lists products, takes orders, fulfils within the locality / area cluster.

## Personas served & primary CTA

- Concerned Citizen → "Find my Kendra"
- Member → "Order from local Kendra"
- Saathi / Org → "Operate a Kendra"
- Operating team → `/admin/sevakendra` for onboarding hubs, payouts, disputes

## Public surface

- `/sevakendra` — Kendra directory (locality-faceted)
- `/sevakendra/[slug]` — Kendra detail (products, hours, contact)
- `/sevakendra/[slug]/order` — order flow
- `/sevakendra/operate` — apply to operate a Kendra
- `/sevakendra/me/orders` — my orders

## Admin surface

- `/admin/sevakendra` (roles: `unit_admin_sevakendra`, `super_admin`, `steward`)
- Tabs: Kendras · Pending operators · Orders · Payouts · Disputes

## Tables (v2 cluster 13 + 18 [fwd])

- `kendras`, `kendra_products`, `kendra_orders`, `kendra_payouts` — see [db-v2/tables.md](../db-v2/tables.md)
- Forward tables in cluster 18 (commerce); operator linkage in cluster 13 (saathi field network)
- Create on-ship in P3.4

## Revenue model

- Per-order: SevaPremi takes 7% commission on each order (excl. delivery)
- Setup fee: ₹0 for verified Saathi operators; ₹2,000 one-time for non-Saathi orgs
- Payouts: weekly via Razorpay Route to operator's bank

## Key journeys

- New journey K1 (find Kendra), K2 (operate Kendra), K3 (order) — add in P3.4

## Vertical-slice acceptance

- [ ] `/sevakendra` directory
- [ ] `/sevakendra/[slug]` detail + product list
- [ ] `/sevakendra/[slug]/order` checkout
- [ ] `/sevakendra/operate` application flow
- [ ] `/admin/sevakendra` operator onboarding + order ops
- [ ] Razorpay Route for split payments
- [ ] Happy-path test (operator apply → admin approve → list product → user order → fulfilled → payout)
- [ ] RLS: operator sees own Kendra's orders only; admin sees all
- [ ] Help articles: `/help/sevakendra`, `/help/operate-a-kendra`

## Open questions

- Whether to integrate a 3PL (Shiprocket / Delhivery) or stay hyperlocal-only at launch. Default: hyperlocal-only (delivery by operator).
