# ADR 012 — SevaShop drop-ship-first fulfilment (prepaid-only, Kendra dormant, 3PL delivery) — amends ADR 011

> **Status:** Accepted · 17 Jun 2026
> **Decided by:** Ajay (founder)
> **Amends / partially supersedes:** [ADR 011 — SevaShop custodial commerce](011-sevashop-custodial-commerce.md) (D1 Kendra fulfilment, COD path, own-gig delivery)
> **Implements:** [.claude/plans/p3.9-sevashop-ux.md](../../.claude/plans/p3.9-sevashop-ux.md) (buyer UX, already built) · re-scopes [.claude/plans/p3.9-sevashop-commerce.md](../../.claude/plans/p3.9-sevashop-commerce.md)

## Context

[ADR 011](011-sevashop-custodial-commerce.md) defined SevaShop as a **custodial, SevaKendra-fulfilled** marketplace: merchants deposit stock at Local SevaKendras (consignment/wholesale), orders ship from the nearest stocking Kendra, payment is prepaid (Razorpay **Route splits**) **or COD** (Kendra cash ledger), delivered by SevaPremi's own gig partners or self-pickup.

Pilot reality is that we do **not** yet have Kendra density, inventory operations, or cash-handling staff to launch a Kendra-first model. The founder decision (17 Jun 2026) is to launch **drop-ship-first** and keep the Kendra machinery dormant until it's worth activating. The buyer UX in [.claude/plans/p3.9-sevashop-ux.md](../../.claude/plans/p3.9-sevashop-ux.md) is already model-agnostic (it never surfaces a Kendra), so this ADR changes the **fulfilment + money + delivery** model behind it, not the storefront.

## Decisions (founder, 17 Jun 2026)

### D1 — Drop-ship-first fulfilment

Merchants hold their **own** stock and ship **per order**. No Kendra holds inventory at launch. Routing is trivial: every `sevashop_order_items` line already carries `merchant_id`, so an order routes to the product's merchant. A cart spanning multiple merchants **splits into one shipment per merchant**. This **replaces ADR 011 D1** (nearest-stocking-Kendra fulfilment) and retires the launch-time single-serving-Kendra cart constraint (P3.9 open-question #9).

### D2 — Prepaid only; no COD

**COD is dropped.** The `cod_collections` cash ledger, delivery-partner cash float, remittance reconciliation, and COD-RTO paths are **not built** at launch. `sevashop_orders.payment_method` defaults to `prepaid`; the `cod` enum value stays in schema but is unused. This **supersedes ADR 011 D3** and removes the heaviest part of the rule-6 carve-out (physical cash custody).

### D3 — SevaPremi collects, then settles to the merchant

The buyer pays SevaPremi (prepaid, Razorpay); SevaPremi settles the merchant's net (gross − commission) on a payout cadence **after a return-window hold**. Two implementation paths — **payments/CA review picks one before money ships**:

**Decided (17 Jun 2026): full capture to a SevaPremi account + RazorpayX payout.** The buyer's full payment is captured to SevaPremi (**no Route split at capture**); merchants are settled their net (gross − commission, from `sevashop_order_items.merchant_payable_paise`) on a payout cadence after the return-window hold. The Route-with-hold alternative was considered and rejected (founder prefers direct collection then settlement).

**Consequence — custody widens.** SevaPremi now **holds the prepaid principal** until settlement, so ADR 011 Decision B's scoped hard-rule-6 carve-out widens from "Route-facilitated, no principal custody" to **"platform-custodied prepaid commerce principal."** Donations stay strictly non-custody.

**Compliance gate (blocker before live money).** SevaPremi holding customer funds engages **RBI Payment Aggregator / nodal-account norms** — go live only via a Razorpay **nodal/escrow** arrangement with payments-legal + CA sign-off. (Test Razorpay keys move no real money, so the flow can be built + piloted now.)

`merchant_settlements` + `payouts` (already in the schema) carry settlement; all transitions run through SECURITY DEFINER functions (ADR 011 Decision C stands).

### D4 — Kendra layer dormant

All `kendras` / `kendra_inventory` / `kendra_serviceability` / `kendra_stock_ledger` / `merchant_consignments` / `consignment_lines` tables **stay in the schema** but carry **no active buyer or operator flow**. `sevashop_orders.kendra_id` becomes **nullable** (orders no longer require a serving Kendra). Reactivation is a **future** decision with **no trigger defined now**; when it lands, the Kendra layer adds fast-mover stocking **and** Kendra self-pickup.

### D5 — Third-party delivery (3PL)

Delivery is by **third-party partners** (Shiprocket / Delhivery or the merchant's own courier with a tracking number). SevaPremi's own gig fleet ("SevaDoot") and Kendra self-pickup are **deferred with the Kendra layer**. Launch can be **manual** (merchant marks shipped + provides tracking); a 3PL API integration is a fast-follow. `delivery_assignments` is repurposed/optional; the own-gig `delivery_partners` KYC flow is **not** built now. This **supersedes ADR 011 D4**.

### D6 — Seller-of-record: merchant is principal seller

Drop-ship makes the **merchant the principal seller** and **SevaPremi the marketplace operator** → **TCS u/s 52 + GSTR-8**; the tax invoice is issued in the **merchant's** name. **CA review remains a hard gate** before any settlement/payout/tax code ships (same gate as ADR 011 / plan P3.9.0 & .7).

### D7 — Returns & refunds

Prepaid refunds via Razorpay. The merchant settlement is held `hold_days` as the **return window** (release after). No Kendra RTO — the merchant handles restock (drop-ship).

## What this changes in ADR 011

| ADR 011                                                                                       | ADR 012                                                                                                                                     |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **D1** Fulfil from nearest stocking Kendra                                                    | **Drop-ship from the merchant**; Kendra dormant                                                                                             |
| **D3** Prepaid (Route split) **+ COD**                                                        | **Prepaid only**; no COD                                                                                                                    |
| **D4** Own gig delivery + self-pickup                                                         | **3rd-party delivery**; pickup deferred                                                                                                     |
| **Decision B** carve-out: COD cash held at Kendra; prepaid Route-split (no principal custody) | COD custody **removed**; prepaid is **collect-then-settle** via Route-hold (principal stays in the aggregator ledger, not SevaPremi's bank) |
| Decisions A (tables) & C (definer-function settlement)                                        | **Unchanged.** Schema stays; Kendra/COD tables go dormant, not dropped                                                                      |

Donation **non-custody is untouched** — this ADR concerns SevaShop commerce only.

## Schema deltas (additive / relaxing — covered by this ADR as freeze waiver)

- `sevashop_orders.kendra_id` → **nullable** (was required by the Kendra model).
- `payment_method` default `'prepaid'`; `cod` value retained, unused.
- (Optional, deferrable) tracking-number columns on `delivery_assignments` for 3PL.
- **No new tables. No CHECK widened.** Kendra/consignment/COD tables remain, dormant.

## Code implication (the cart's last coupling)

**Done** (PR [#153](https://github.com/ajaysanghani/sevapremi/pull/153)): `startCheckout` no longer requires a `kendraId` — placement goes through `sevashop_place_order_dropship` (order bound to merchant(s), not a Kendra) and, per D3, captures the **full amount to SevaPremi with no Route split**. Merchant payout (RazorpayX from `merchant_payable_paise`) is the next sub-slice; live money still gated on the PA/nodal compliance sign-off.

## Consequences

**Positive** — Launchable now: no Kendra ops, no cash handling, no consignment intake. Storefront unchanged (already model-agnostic). Schema untouched except a nullability relaxation; the Kendra investment is preserved for later, not thrown away.

**Negative / risks**

- **Payment-aggregator exposure (D3).** Capture-to-SevaPremi means the platform **holds the principal** → RBI PA / nodal-account norms apply. **Mitigation:** nodal/escrow arrangement + payments-legal & CA sign-off before live keys; test keys (no real money) unblock the build now.
- **Marketplace-operator tax (D6).** TCS u/s 52 + GSTR-8; merchant-name invoicing. **Mitigation:** CA review hard gate (unchanged).
- **Multi-merchant cart** means multi-shipment delivery economics (per-merchant fees/ETAs). **Open item** below.

## Open items

1. ~~Razorpay mechanism~~ — **DECIDED (D3): full capture to SevaPremi + RazorpayX payout.** Remaining: the merchant **payout engine** (RazorpayX from `merchant_payable_paise`) + the nodal/escrow + PA compliance sign-off before live keys.
2. **Multi-merchant cart** — per-merchant shipment + delivery-fee model, or restrict one merchant per order at launch.
3. **3PL** — which partner; manual-tracking launch vs API integration timing.
4. **Kendra reactivation trigger** — explicitly undecided (revisit when density/volume warrants).
