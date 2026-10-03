# ADR 011 — SevaShop custodial commerce (Kendra fulfilment, COD ledger, delivery) + hard-rule-6 carve-out

> **Status:** Accepted · 14 Jun 2026
> **Decided by:** Ajay (founder)
> **Builds on:** [db-v2 freeze](../db-v2/freeze-checklist.md), [content-traits](../foundations/content-traits.md), Cluster 13 (`kendras`), Cluster 17 (payments), Cluster 18 (commerce stub) · **Implements:** [.claude/plans/p3.9-sevashop-commerce.md](../../.claude/plans/p3.9-sevashop-commerce.md)

## Context

EcoBazaar is being renamed **SevaShop** and promoted from a "coming-soon" **non-custody deep-link** teaser to a real **hyperlocal eco-commerce network**: EcoMerchants deposit goods (consignment or wholesale) at Local SevaKendras run by a SevaSaathi Lead; members order from one catalogue; orders are fulfilled from the nearest stocking Kendra and delivered by SevaPremi delivery partners or self-pickup; payment is prepaid (Razorpay) **or** COD. (Founder decisions D1–D4, 14 Jun 2026, in the plan.)

Two things block the build:

1. **The frozen Cluster-18 stub is non-custodial by design.** `sevashop_orders` in [db-v2/tables.md](../db-v2/tables.md) carries the invariant: _"the platform is never beneficiary/escrow — these rows record a buyer↔seller transaction settled on the seller's provider account (like `donation_referrals`)."_ The new model **collects COD cash through the Kendra** and **runs a settlement ledger** that owes merchants — i.e. the platform **does** custody cash. This reverses the stub's invariant and engages **CLAUDE.md hard rule #6 (Non-custody)**.
2. **The build adds ~18 tables beyond the 15 forward-declared Cluster-18 tables**, and re-specs `sevashop_listings`/`sevashop_orders`. DB v2 is **frozen** until 2027-05; beyond-freeze schema needs an ADR before code.

## Decision A — Re-spec + extend Cluster 18 commerce as a custodial hyperlocal-fulfilment design

Replace the non-custody stub with the catalogue / inventory / order / payment / settlement / delivery tables specified in [plan §6](../../.claude/plans/p3.9-sevashop-commerce.md#6-database-design--sevashop-fulfilment-cluster). `sevashop_listings` → **`sevashop_products`**; `sevashop_orders` is re-spec'd custodial-aware (`payment_method`, `fulfillment_method`, encrypted address). New tables: `merchants`, `merchant_agreements`, `product_kinds`, `kendra_serviceability`, `kendra_inventory`, `kendra_stock_ledger`, `merchant_consignments`, `consignment_lines`, `sevashop_order_items`, `razorpay_linked_accounts`, `sevashop_payments`, `sevashop_payment_splits`, `merchant_settlements`, `cod_collections`, `payouts`, `delivery_partners`, `delivery_assignments`, `sevashop_reviews`, `sevashop_returns`.

**No existing CHECK constraint is widened.** Unlike [ADR 006](006-missions-first-class-entity.md), `product` is **already** a first-class polymorphic peer (content-traits §4), so the catalogue inherits `media` / `entity_tags` / `entity_categories` / `reactions` with zero constraint edits. Merchant/delivery/order engagement is modelled on **dedicated tables**, not by adding new polymorphic values. `transactions` (membership-only) is **not** widened — commerce money lives in commerce-specific tables.

## Decision B — Scoped carve-out to hard rule #6 (Non-custody)

Hard rule #6 is amended to read, in effect: _SevaPremi does not custody **donated** funds; donations flow donor→NGO directly via `donation_referrals` (record, not hold). **Commerce** (SevaShop/Kendra) is custodial in two narrow ways: (a) **COD cash** collected by a delivery partner is held at the Kendra/operator until merchant settlement; (b) **prepaid** funds are split at capture via **Razorpay Route** to merchant/operator linked accounts — the platform keeps only its commission and is **not** the escrow beneficiary for the principal._

The exception is **scoped strictly to SevaShop commerce cash**. It authorises **no** custody of donations, CSR, or grant pass-through — those remain non-custodial per the unchanged Charter line. The custodial cash path is the minimum required to support the founder-chosen COD + consignment model.

## Decision C — Transactions settle on a defined, audited path (never raw UPDATE)

- **Prepaid + Route:** at capture, Razorpay Route transfers split to merchant + operator linked accounts; `merchant_settlements` rows post `route_auto` / `paid`. Platform never holds principal.
- **COD:** delivery partner collects → `cod_collections` (`collected → remitted → reconciled`) → operator confirms remittance → `merchant_settlements` `due` → `payouts` (RazorpayX) `paid`.
- **Wholesale:** `merchant_settlements` `due` posts at **goods-receipt** (Kendra bought the stock), independent of sale.
- All money/stock/state transitions run through **SECURITY DEFINER** functions; client/agent identities have no write on ledgers, settlements, payments, or stock.

## Freeze waiver

A deliberate, founder-blessed exception to the v2 freeze / CLAUDE.md hard rule #7. Justification: the freeze exists to prevent **backfills and breakage on existing tables**; this work is **additive** (new tables) plus a **re-spec of forward-declared, never-built stub tables** — no backfill, no rewrite of live data, and **no existing CHECK widened**. The carve-out to hard rule #6 is scoped strictly to SevaShop commerce cash (Decision B). Any future custody of donations/CSR/grants still needs its own ADR; any new polymorphic value still needs its own ADR.

## Why not the alternatives

| Option                                                          | Why rejected                                                                                                                                                                                            |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Keep the non-custody deep-link model**                        | Cannot support COD, consignment settlement, Kendra inventory, or delivery payouts — i.e. the entire founder-chosen model.                                                                               |
| **Pure Razorpay Route, no cash ledger**                         | Route handles prepaid splits but **not** COD cash, which is collected physically; COD reconciliation is inherently custodial at the cash layer.                                                         |
| **Full platform custody (merchant-of-record for everything)**   | Maximises control but makes the platform escrow for **all** principal → heavier GST/TCS, and over-broadens the hard-rule-6 exception beyond what's needed. Route keeps prepaid principal off our books. |
| **Add `merchant`/`order` as polymorphic values (à la ADR 006)** | Unnecessary — engagement here is dedicated-table-shaped; widening CHECKs would touch frozen constraints for no gain.                                                                                    |

## Consequences

### Positive

- Unblocks the full SevaShop commerce + fulfilment + delivery build on a clean, additive schema.
- Catalogue inherits the entire polymorphic engagement stack for free (no migration to existing tables).
- Custody is **narrowly** scoped and auditable (COD ledger + Route splits), preserving the donation non-custody Charter line intact.

### Negative

- A real exception to hard rule #6 — sets a precedent. **Mitigation:** scoped strictly to SevaShop commerce cash; donations/CSR/grants explicitly excluded; any extension needs a new ADR.
- Custodial COD triggers **GST seller-of-record + TCS u/s 52** questions. **Mitigation:** **CA review is a hard gate in plan phase P3.9.0** before any settlement/payout code ships.
- ~18 new tables. **Mitigation:** shipped as vertical slices (plan §9), each with RLS + negative tests.

### Neutral

- Resolves the open [Razorpay webhook idempotency](../pending-decisions.md#razorpay-webhook-idempotency) pending-decision (locks `event_id` keying on `webhook_events`) when payment code lands.

## Revisit / rollback

- **Revisit** if pilot shows COD reconciliation/float risk is unmanageable → fall back to **prepaid-only via Route** (drops the cash custody path; donations line never moved).
- **Rollback** = the new tables are additive and feature-flagged; disabling the SevaShop checkout flag + leaving tables unused reverts behaviour without touching donations or membership flows.

## References

- Plan: [.claude/plans/p3.9-sevashop-commerce.md](../../.claude/plans/p3.9-sevashop-commerce.md)
- [foundations/payments-non-custody.md](../foundations/payments-non-custody.md) — the rule this ADR carves an exception into.
- [db-v2/tables.md](../db-v2/tables.md) — Cluster 18 stub re-spec'd here; Clusters 13 + 17.
- [foundations/content-traits.md](../foundations/content-traits.md) — `product` already a polymorphic peer (why no CHECK widening).
- Precedent: [ADR 006](006-missions-first-class-entity.md) — scoped freeze-waiver pattern.
