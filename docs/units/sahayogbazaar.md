# Sahayog Bazaar

> **Renamed from EcoBazaar** (14 Jun 2026, slice P3.9.1). The original **non-custody
> deep-link** model is **superseded** — Sahayog Bazaar is being rebuilt as a **custodial,
> Kendra-fulfilled hyperlocal marketplace**. Full design:
> [.claude/plans/p3.9-sevashop-commerce.md](../../.claude/plans/p3.9-sevashop-commerce.md) ·
> gate: [ADR 011](../adr/011-sevashop-custodial-commerce.md).

## Purpose

Hyperlocal marketplace for **vetted eco-friendly goods** — Khadi, organic, artisan, ethical,
locality-specific. **EcoMerchants** deposit products (consignment **or** wholesale, per agreement)
at **Local SevaKendras** operated by a **SevaSaathi Lead**; members order from one catalogue,
fulfilled from the nearest stocking Kendra and delivered by SevaPremi delivery partners or
self-pickup.

## Personas served & primary CTA

- Member / Concerned Citizen → "Shop Sahayog Bazaar"
- EcoMerchant (NGO / SHG / small business) → "Sell on Sahayog Bazaar"
- SevaSaathi Lead → "Operate a Kendra"
- Delivery partner ("SevaDoot") → "Deliver with Sahayog Bazaar"
- Operating team → `/admin/sevashop`

## Public surface (target)

- `/sevashop` — catalogue (faceted by category + merchant + Kendra + locality)
- `/sevashop/[product-slug]` — product detail + add to cart
- `/sevashop/sell` — merchant application · `/sevashop/merchant` — merchant console
- `/sevashop/kendra` — Kendra operator console · `/sevashop/delivery` — delivery-partner console
- `/sevashop/me/orders` — my orders
- `/stakeholders/ecomerchant` — EcoMerchant one-pager (P3.9.2)

- `/sevashop/cart` — session cart + prepaid checkout (P3.9.5) · `/sevashop/me/orders/[orderNo]` — order tracking
- `/sevashop/kendra/orders` — operator order-fulfilment console (pack)

> **Today (through P3.9.5):** catalogue + product detail (.3), Kendra inventory + consignment (.4),
> and **prepaid checkout** (.5) are built. Checkout ships **behind `NEXT_PUBLIC_SEVASHOP_CHECKOUT`**
> (OFF until Razorpay test creds land) — with the flag off, `/sevashop` stays the read-only catalogue
> and `/sevashop/cart` shows an "opening soon" gate. `/eco-bazaar` 301-redirects here.

## Checkout model — **custodial (revised)**

Per [ADR 011](../adr/011-sevashop-custodial-commerce.md), the original non-custody deep-link model
is replaced: **prepaid** splits via **Razorpay Route** (no principal custody) + **COD** cash tracked
in a Kendra settlement **ledger**. Donations remain strictly non-custody — the hard-rule-6 carve-out
is scoped to Sahayog Bazaar commerce cash only.

## Tables

See [plan §6](../../.claude/plans/p3.9-sevashop-commerce.md#6-database-design--sevashop-fulfilment-cluster).
Re-specs the Cluster-18 `sevashop_*` stub + adds the inventory / order / settlement / delivery
cluster. `product` is already a polymorphic peer → catalogue inherits media/tags/categories/reactions
with no CHECK widening.

## Revenue model

- Per-order commission (per `merchant_agreements`; consignment vs wholesale terms)
- Merchant listing tiers (free for Saathi-led / NGO; fee for commercial vendors)
- Featured slots (paid via Razorpay)

## Build sequence

P3.9.1 rename (this) → .2 EcoMerchant one-pager → .3 catalogue → .4 inventory/consignment →
.5 prepaid checkout → .6 delivery + pickup → .7 COD + settlements + payouts → .8 returns + reviews →
.9 hardening.

## Open questions

- **GST seller-of-record per `terms_kind`** (consignment → marketplace operator + TCS §52;
  wholesale → principal seller) — CA review gates P3.9.7. See [plan §10](../../.claude/plans/p3.9-sevashop-commerce.md).
- Multi-Kendra cart (launch restricts a cart to one serving Kendra).
