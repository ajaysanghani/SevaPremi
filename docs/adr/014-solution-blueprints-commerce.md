# ADR 014 — Solution Blueprints: rename + commercialise with a 3-way Route split (designer / NGO / SevaPremi)

> **Status:** Accepted · 22 Jun 2026
> **Decided by:** Ajay (founder)
> **Implements:** [.claude/plans/p3.12-solution-blueprints-commerce.md](../../.claude/plans/p3.12-solution-blueprints-commerce.md)
> **Builds on:** [ADR 011 — SevaShop custodial commerce](011-sevashop-custodial-commerce.md) (Decision B carve-out, Decision C definer-settlement), [ADR 012 — drop-ship-first](012-sevashop-dropship-first.md) (collect-then-settle context), [content-traits](../foundations/content-traits.md), v2 Cluster 4 (`content` / `solution_details`), Cluster 17 (payments), Cluster 18 (`linked_accounts`)
> **Freeze waiver:** yes — adds ~7 tables **and** renames shipped tables/enum values during the v2 freeze (to 2027-05). See §Freeze waiver.

## Context

Solution Templates today are **free**: openly authored (P3.10 slice 3), AI-screened + expert-verified, adopted into Missions for free (`mission_solution_templates`, `adopted_count`). The founder decision (22 Jun 2026) is to:

1. **Rename "Solution Template" → "Solution Blueprint"** everywhere — **UI and DB** (founder chose the full rename over UI-only).
2. **Sell** Blueprints under three pricing modes — **free / fixed / pay-what-you-wish** — with a **3-way revenue split**: Blueprint **Designer** (author) 50–70%, a registered **NGO** ≥10%, **SevaPremi** 20–40%.
3. Structure each Blueprint into 7 parts: **Problem Dossier · Solution Blueprint (approach) · Playbook · SOPs · Roles · Tools · Metrics**, with a **free preview / paid unlock** line.

Three things block the build:

- **DB v2 freeze.** The new commerce tables are beyond-freeze, and the rename **mutates shipped tables + live data** — both need an ADR before code.
- **Hard rule #6 (non-custody).** Paying an individual designer + an NGO out of a sale means third-party funds flow through the platform unless structured to avoid custody. ADR 011's carve-out covers SevaShop commerce cash, not blueprint payees.
- **`solution_template` is a shipped polymorphic value** baked into `content.type` + the `entity_tags` / `endorsements` CHECKs + the `auth_can_see()` arm + the `mission_solution_templates` join — so the DB rename is non-trivial.

## Decision A — Additive blueprint-commerce tables; reuse the polymorphic stack

New tables (plan §5): `blueprint_sections`, `blueprint_listings`, `blueprint_ngo_options`, `blueprint_entitlements`, `blueprint_orders`, `blueprint_payment_splits`, `blueprint_promo_codes`. Extend `linked_accounts.payee_kind` with `designer` + `ngo`.

**No new polymorphic value is created.** `solution_template`/`solution_blueprint` is **already** a first-class peer (`content.type`), so the Blueprint inherits `media` (Tools/files), `entity_tags`, `entity_categories`, `endorsements`, `reactions`, `entity_stakeholders` (NGO/co-author credit), and `impact_metrics` (the Metrics section) with **zero CHECK widening**. `transactions`/`wallets` (membership-only) are **not** touched — blueprint money lives in blueprint-specific tables, mirroring SevaShop (ADR 011 Decision A).

## Decision B — Full rename `solution_template` → `solution_blueprint` (DB + app)

A single atomic migration: `solution_details` → `solution_blueprint_details`; `mission_solution_templates` → `mission_solution_blueprints`; migrate the `content.type` value `'solution_template'` → `'solution_blueprint'` and every CHECK that lists it (`content.type`, `entity_tags.entity_type`, `endorsements.entity_type`); `UPDATE` existing live rows (`content`, `reactions`, `user_follows`, etc.); update the `auth_can_see()` arm; reattach RLS policies and re-`GRANT`. App in the same PR: `/solutions` → `/blueprints` (301 redirect), `packages/validators/src/solution-template.ts` renamed, components + copy.

Note: the polymorphic accessory rows (`entity_tags` / `media` / `reactions` / `endorsements` / `user_follows`) key blueprint rows under `entity_type='content'`, **not** `'solution_template'`, so they need **no** data migration and `auth_can_see()` has no solution arm to touch — the value rename is confined to `content.type` (CHECK + data) plus the audit*log free-text columns. The founder confirmed the full value rename (incl. PostHog event-name strings) despite this finding (22 Jun 2026). This is a **rename only — no shape or semantic change.** The freeze exists to prevent backfill/breakage; this is a deterministic value/identifier swap with a Test→Live `pnpm db:diff` parity gate and full rollback (rename back). The forward-declared LMS-style `swavikas*\*`precedent (ADR 013) kept unused enum values; here we instead **cleanly rename a live value** because keeping a stale`solution_template` identifier alongside a "Blueprint" product is exactly the kind of drift Hard Rule 8 warns against.

## Decision C — Custody = Razorpay Route split-at-capture; carve-out extended to `designer` + `ngo`

Buyer pays once; **Razorpay Route splits the payment at capture** to up to three linked accounts (designer, NGO, SevaPremi-commission). SevaPremi **never holds the principal** → Hard Rule 6 stays intact. This **extends ADR 011 Decision B**: the scoped commerce carve-out now also covers **blueprint payees `designer` and `ngo`** (Route-facilitated, no principal custody).

**Deliberate divergence from ADR 012.** SevaShop moved to _collect-then-settle_ (full capture to SevaPremi + RazorpayX payout), which makes SevaPremi hold principal and engages RBI PA/nodal norms. Blueprints **stay on Route** precisely to (a) avoid PA/nodal exposure and (b) pay an **individual** designer directly without SevaPremi becoming merchant-of-record for the designer's earnings. All split/settlement transitions run through **SECURITY DEFINER** functions; client/agent identities have **no** write on orders, splits, entitlements, or listings (ADR 011 Decision C stands).

## Decision D — Pricing, split algorithm, freemium gating, promo

- **Coupled split (not three free ranges):** `platform_pct` = config (default 30, bounded 20–40); `ngo_pct` = designer-set, floor 10; `designer_pct = 100 − platform_pct − ngo_pct`, **hard floor 40** (listing rejected otherwise). Persisted as a per-order snapshot; never recomputed.
- **Freemium line:** **free** = Problem Dossier + Solution Blueprint overview (the _why/what_); **paid unlock** = Playbook + SOPs + Tools (the _how_). `blueprint_sections.is_premium` drives the paywall; access via a `blueprint_entitlements` row, enforced in RLS.
- **PWYW** needs a non-zero floor (`min_pwyw_paise`); `free` is a distinct mode, not PWYW-of-zero.
- **Promo discounts** subtract from the **designer's rupee share only**, capped so it never goes below ₹0; NGO + SevaPremi shares stay whole; designers must **opt in** per-listing (`promo_opt_in`).
- **NGO selection:** designer designates eligible verified `ngo` stakeholders (`blueprint_ngo_options`); buyer picks at checkout; platform default config is the fallback.

## Decision E — Tax / seller-of-record treatment is a hard CA gate (FOUNDER-WAIVED 22 Jun 2026)

The NGO share's nature — **donation (80G receipt)** vs **service fee (GST)** — the designer payout **TDS** (194-series), GST registration / e-invoicing, and the **refund policy** (recommend non-refundable digital good, or refund only before Route settles, since post-settlement claw-back from the NGO is impractical) all change checkout copy + invoicing. This was originally a **hard gate on money Slices 5–8** (mirrors the ADR 011 / 012 gate). Test Razorpay keys move no real money, so the flow can be built + piloted before sign-off.

### Resolution — founder waiver (22 Jun 2026)

The founder (Ajay) **waived the hard CA gate** and elected to proceed through the money slices, recording the following **provisional** tax positions. These are founder business decisions, **not** professional tax/legal certification:

- **NGO share = donation → 80G receipt.** The NGO share is treated as a charitable donation; the buyer is eligible for an 80G receipt. The designated NGO must hold a valid 80G registration. Seva-aligned; preserves the donation framing.
- **Refund policy = non-refundable digital good.** Once purchased, a Blueprint is a delivered digital product with no refund. Avoids post-settlement claw-back from the NGO/designer.
- **Designer payout TDS (recorded default):** the designer is paid **directly via Razorpay Route** (SevaPremi never holds the principal — Decision C). SevaPremi is therefore **not** the payer of the designer's income and does **not** deduct 194-series TDS; the designer is responsible for their own income-tax reporting.
- **Seller-of-record (recorded default):** SevaPremi is merchant-of-record **only for its own platform commission** (the SevaPremi share). The designer and the NGO are paid principals via the Route split. GST registration / e-invoicing obligations attach to the **platform commission only**, not to the designer or NGO shares.

> **Standing recommendation (does NOT block the build):** a qualified Chartered Accountant / payments-legal professional **should confirm** the four positions above **before Razorpay Route is enabled with real (live-key) money** — i.e. before Slice 6 ships to production with live keys. The waiver unblocks the build + Test-key pilot; it does not substitute for professional certification when real rupees move. If the CA later disagrees, the positions above (and the checkout copy / invoicing that depend on them) must be revised before live launch.

## Freeze waiver

Founder-blessed exception to the v2 freeze / Hard Rule 7. Two parts: (1) **additive** — ~7 new tables + a `linked_accounts` enum extension, no existing table dropped (Decision A); (2) **rename** — a deterministic identifier/value swap on shipped tables with no shape change, Test→Live parity-gated and reversible (Decision B). The Hard-Rule-6 carve-out is scoped strictly to **blueprint commerce payees** (Decision C) — donations/CSR/grants stay non-custody. Any new polymorphic value, or any custody beyond blueprint commerce, still needs its own ADR.

## Why not the alternatives

| Option                                                                            | Why rejected                                                                                                                                                                               |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **UI-only rename, keep `solution_template` in DB**                                | Founder chose the full rename; a stale internal value beside a "Blueprint" product is the drift Hard Rule 8 warns against. Accepted cost: a real (but rename-only) migration on live data. |
| **Collect-then-settle (à la ADR 012)**                                            | Makes SevaPremi hold principal → RBI PA/nodal exposure, and makes SevaPremi merchant-of-record for an **individual** designer's income. Route keeps both off our books.                    |
| **NGO share via `donation_referrals` only (record-not-hold), no designer payout** | Doesn't deliver the founder's 3-way split; designers can't earn. (Was the conservative phased option; founder chose straight-to-full.)                                                     |
| **Add `blueprint`/`order` as new polymorphic values**                             | Unnecessary — `solution_template` is already a peer; commerce engagement is dedicated-table-shaped. Widening CHECKs would touch frozen constraints for no gain.                            |
| **Free knowledge only (don't sell)**                                              | Forecloses the designer-incentive + NGO-funding model the founder wants; freemium line keeps the _why/what_ free.                                                                          |

## Consequences

**Positive**

- Unblocks the full Blueprint commercialisation on a mostly-additive schema; engagement stack inherited free.
- Route keeps the principal off SevaPremi's books → **lighter compliance** than SevaShop's collect-then-settle, and pays designers directly.
- Freemium line keeps Problem Dossier + approach **free** (mission-aligned) while monetising the implementation detail.

**Negative / risks**

- **The rename mutates live data** — the one non-additive act. _Mitigation:_ rename-only (no shape change), single atomic migration, `pnpm db:diff` Test→Live parity, preview-verify before `[deploy]`, reversible.
- **KYC onboarding is the real lift** — paid designers are individuals → PAN/bank PII under Hard Rule 10 (pgsodium + `_safe` redacted views). _Mitigation:_ dedicated Slice 5; checkout refuses if payee linked account not `active`.
- **Carve-out precedent widens** to individual payees. _Mitigation:_ scoped strictly to blueprint commerce; Route (no principal custody); donations untouched.
- **Tax/seller-of-record** (Decision E). _Mitigation:_ CA hard gate before money slices; test keys unblock the build.
- **Mission-fit of paywalling the "how".** _Mitigation:_ the _why/what_ stays free; only Playbook/SOPs/Tools gate.

**Neutral**

- The deferred anon→membership Razorpay webhook P0 is fixed as a prerequisite to the checkout slice (same webhook).

## Revisit / rollback

- **Revisit** if designer Route-KYC friction kills supply → fall back to **NGO-only `donation_referrals`** flow (no designer payout) while keeping free + freemium.
- **Revisit** the Route choice if a unified commerce-settlement engine with ADR 012 is preferred later (would re-open Decision C).
- **Rollback** = commerce tables are additive + feature-flagged (disable the blueprint-checkout flag → reverts to free behaviour); the rename is reversible via an inverse migration.

## References

- Plan: [.claude/plans/p3.12-solution-blueprints-commerce.md](../../.claude/plans/p3.12-solution-blueprints-commerce.md)
- [foundations/payments-non-custody.md](../foundations/payments-non-custody.md) — the rule Decision C carves into.
- [foundations/content-traits.md](../foundations/content-traits.md) — `solution_template` already a polymorphic peer (why no CHECK widening).
- Precedent: [ADR 011](011-sevashop-custodial-commerce.md) (carve-out + definer-settlement), [ADR 012](012-sevashop-dropship-first.md) (settlement-model divergence), [ADR 006](006-missions-first-class-entity.md) (scoped freeze-waiver pattern).
