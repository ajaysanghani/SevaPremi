# Plan — SevaPremi v2.1 pivot delta (terminology + new subsystems)

> **Status:** APPROVED 21 May 2026 — executing. **Locked:** D1 = **points-only**
> (no PPI licence → **no held user money** in any wallet); D2 = terse tables +
> Seva\* brand; D3 = SevaLeader renames Solver (Changeleader persona stays);
> D4 = **single-level** rewards (anti-MLM). · **Owner:** ajay@10xgrowth.com
> Delta on the frozen v2 blueprint (`db-v2-freeze-blueprint.md` + `docs/db-v2/`).

## 0. Guardrails

- The v2 blueprint is **pre-SQL** → every change here is a **doc edit** (free).
- New features are **additive tables** → freeze-safe. Renames are pre-SQL →
  free. Drops (Vastra) are fine — nothing shipped.
- **Park** the truly-futuristic; **provision** the near-ish as forward tables
  (modelled now, created on-ship). Same core-freeze discipline.

## 1. Terminology / brand map (RENAME — do on approval)

| Concept                           | New brand      | DB table(s)                                                                              | Action               |
| --------------------------------- | -------------- | ---------------------------------------------------------------------------------------- | -------------------- |
| Every member/user                 | **SevaPremi**  | `profiles`                                                                               | no change (the base) |
| Solver (capable-people directory) | **SevaLeader** | `solver_profiles`→`sevaleader_profiles`, `solver_availability`→`sevaleader_availability` | rename               |
| Saathi field network              | **SevaSaathi** | `saathi_*`                                                                               | brand-only (see D2)  |
| Locality/area hubs                | **SevaKendra** | `kendras` (+ `layer`, see §2)                                                            | extend               |
| Vastra apparel                    | —              | `vastra_skus/orders/slogans`                                                             | **DROP**             |
| EcoBazaar / marketplace           | **SevaShop**   | `marketplace_*` → `sevashop_*`                                                           | rename (D2)          |
| Academy / learning                | **SwaVikas**   | `academy_*` → `SwaVikas_*`                                                               | rename (D2)          |
| In-person gatherings              | **SevaMilan**  | `events`, `local_circle_meetups`                                                         | brand-only           |
| Travel-together journeys          | **SevaYatra**  | new `yatras` (moved OUT of Learning)                                                     | provision (§2)       |

**Hierarchy after rebrand:** everyone is a **SevaPremi**; some become
**SevaLeaders** (elevated contributors — the renamed Solver projection); the
official granted field role is **SevaSaathi** (unchanged hierarchy); hubs are
**SevaKendra** at Area-Cluster / District / State. These coexist on one
`profiles` row (multi-persona).

## 2. New subsystems to PROVISION now (additive, freeze-safe)

| Subsystem                                              | Tables (proposed)                                                                                                                                                                                          | Cluster      | Timing                                                                                         |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------- | --------- | ---------------- | --- | --- |
| **Seva commitment** (pledge ~25h/mo + ~5% expenses)    | `seva_commitments` (profile, `target_hours_per_month`, `target_money_paise`/`pct`, period, status); actuals roll up from `seva_hours_ledger` (generalised from Saathi → **all SevaPremi**) + contributions | 1 (Identity) | now                                                                                            |
| **Wallet (points + money)**                            | extend `wallets`: `points_balance bigint`, `money_balance_paise bigint` (**gated — see D1**); + `wallet_ledger` (entry kind/delta/source/ref)                                                              | 17           | now (points)                                                                                   |
| **Content providers** (SwaVikas collaborators)         | `content_providers` (org/profile, status, default revenue-share %); link from `SwaVikas_tracks.provider_id`                                                                                                | 11           | on-ship                                                                                        |
| **Revenue share / partner payouts**                    | `revenue_share_agreements` (subject_type/id, party_id, role, `share_pct`); `partner_payouts` (party, amount, period, status, ref) — **single-level only (anti-MLM, D4)**                                   | 18           | on-ship                                                                                        |
| **Promo codes**                                        | `promo_codes` (code, owner_party, kind, reward_jsonb, valid window, max_uses); `promo_code_redemptions` (code, redeemer, context, rewarded_party)                                                          | 18           | on-ship (provision)                                                                            |
| **Affiliate program**                                  | `affiliates` (party, status, reward structure); `affiliate_referrals` (affiliate, referred_profile, event, reward) — single-level                                                                          | 18           | on-ship                                                                                        |
| **Internal ads / cross-promo**                         | `promotions` (surface, slot, `promoted_type`/`id`, schedule, audience, sponsor) — generalises `content_features`                                                                                           | 22           | on-ship                                                                                        |
| **Membership** (free/monthly/annual + add-ons)         | `membership_tiers` (exists; add `cadence "free                                                                                                                                                             | monthly      | annual"`); `membership_addons`(addon, tier eligibility, free/discount);`entitlements` (exists) | 17        | now              |
| **Claiming scraped data**                              | `claims` (claimable_type/id, claimant_id, evidence, status); `claimable` flags (`is_placeholder`, `claimed_by`, `claimed_at`) on `profiles`/`organizations`/`stakeholders`/`sevaleader_profiles`           | 1/2          | now                                                                                            |
| **SevaYatra**                                          | `yatras` (slug, theme, locality, itinerary, dates, host); `yatra_participants`                                                                                                                             | 10 (Events)  | on-ship                                                                                        |
| **SevaMilan event types**                              | flexible: `events.format` + `tags(category='event_type')` (not a fixed enum — "more may emerge")                                                                                                           | 10           | now                                                                                            |
| **Beneficiaries** (registered/unregistered)            | persona `beneficiary` (exists) + **placeholder profiles** (`profiles.is_placeholder`) for unregistered, claimable via `claims`                                                                             | 1            | now                                                                                            |
| **Org relationships** (part of / supporting / leading) | `org_members.relationship "owner                                                                                                                                                                           | admin        | member                                                                                         | supporter | leader"` (widen) | 1   | now |
| **SevaKendra layers**                                  | `kendras.layer "area_cluster                                                                                                                                                                               | district     | state"` (+ existing locality_id)                                                               | 13        | on-ship          |
| **Dashboards**                                         | read-side / app-layer (existing facets, `user_interests`, follows, trust metrics power them); optional `saved_views` only if needed                                                                        | —            | park                                                                                           |

## 3. DECISIONS NEEDED (proposed defaults)

- **D1 · Wallet money custody (the big one).** Holding _actual user money_ in a
  wallet = a **Prepaid Payment Instrument** under RBI → needs a PPI licence (or
  a licensed PPI partner) and **collides with the non-custody hard rule**.
  **Proposed default:** ship **points** now (non-monetary, safe); model
  `money_balance_paise` but **gate it** — near-term "money" means SevaPremi's
  _own_ membership credit + _recorded_ (non-custodial) contributions to NGOs
  (like `donation_referrals`), **not** a held user balance. A true held-money
  wallet moves to `pending-decisions.md` pending a PPI licence/partner.
- **D2 · DB table naming.** **Proposed:** keep **terse table names**
  (`saathi_*`, `kendras`, but rename the genuinely-rebranded `solver_*`,
  `marketplace_*`, `academy_*`, drop `vastra_*`) and treat **Seva\*** as the
  **brand/display layer** (UI, `<HelpAnchor>`, help articles) — avoids churn on
  shipped `saathi_*` tables. Alternative: rename every table `sevasaathi_*` etc.
- **D3 · SevaLeader scope.** **Proposed:** SevaLeader = the renamed **Solver**
  projection (elevated-contributor directory). The **Changeleader persona
  stays** (a SevaLeader who leads an Action Circle). Revisit fully merging the
  two later (parked).
- **D4 · Anti-MLM for affiliates/revenue-share.** **Proposed:** **single-level
  only** — an affiliate/host earns on _their direct_ referral/attendee signups;
  **no downstream chains** (consistent with decision C5). Reward structures
  live in a `reward_jsonb` config, tunable without migration.

## 4. PARK (futuristic — note, don't model yet)

Detailed payout mechanics & exact revenue-share ratios; multi-tier affiliate
ladders; ad-targeting/auction; saved-view dashboards; anything not needed to
keep the freeze coherent. (Their _tables_ may still be provisioned as shells;
the _logic_ is parked.)

## 5. Document-change map

| Doc                                                                                | Change                                                                                                                                                                                                                                             |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tables.md`                                                                        | rename solver→sevaleader, marketplace→sevashop, academy→SwaVikas; **drop** vastra; add ~13 provision tables; wallet points/money; org_members.relationship; kendras.layer; placeholder profiles + claims; seva_commitments; events.format. Counts. |
| `decisions.md`                                                                     | new entries: terminology/brand map; D1 wallet custody (+ freeze rationale); D4 anti-MLM extension (affiliates/revenue-share); claiming model; commitments; SevaLeader rename.                                                                      |
| `migration-map.md`                                                                 | vastra dropped; solver/marketplace/academy renames; new create-now/on-ship rows; counts.                                                                                                                                                           |
| `rls-matrix.md`                                                                    | RLS + negative tests for claims, promo, affiliates, revenue-share, wallet (points/money, service-write), commitments, content_providers, placeholder/claimable. PII register: placeholder-profile scraped PII; promo redeemer.                     |
| `storage-r2-map.md`                                                                | content_providers logo; yatra cover; minor.                                                                                                                                                                                                        |
| `freeze-checklist.md`                                                              | add domains: meet&bond (SevaMilan/SevaYatra), SwaVikas+providers, SevaShop, promo/affiliate/revenue-share, commitments, claiming, wallet — prove additive.                                                                                         |
| `data-entry-flows.md`                                                              | new flows: pledge time/money; claim a scraped profile/org; redeem promo code; join affiliate; content-provider course submission; SevaShop order (rename); membership add-on; webinar-host promo reward.                                           |
| `erd.md`                                                                           | new clusters/edges; rename.                                                                                                                                                                                                                        |
| `overview.md`                                                                      | terminology + count; "everyone is a SevaPremi" framing.                                                                                                                                                                                            |
| `consent-and-dpdp.md`                                                              | **scraped-data lawful basis** + claiming = identity verification; placeholder-profile PII; new note.                                                                                                                                               |
| `INDEX.md`                                                                         | counts; (this plan referenced).                                                                                                                                                                                                                    |
| `CLAUDE.md`, `docs/journeys.md`, `docs/help-system.md`, `docs/saathi-hierarchy.md` | **terminology only** (Solver→SevaLeader, brand names, Kendra layers). Handle as a _separate_ platform-docs pass — not part of the db-v2 freeze set.                                                                                                |
| memory                                                                             | update.                                                                                                                                                                                                                                            |

## 6. Risks

1. **Wallet/PPI (D1)** — biggest. Real-money custody is a licensing decision,
   not a schema one. Mitigation: points-now + money-gated.
2. **Scraped-data DPDP** — processing personal data of _non-members_ needs a
   lawful basis + a claim/verification path before they can modify it.
   Mitigation: placeholder profiles are minimal, public-source-attributed,
   claimable with identity proof; `consent-and-dpdp.md` gets a section.
3. **Anti-MLM creep** via affiliates/revenue-share. Mitigation: single-level,
   schema makes chains impossible (D4).
4. **Terminology churn** leaks into platform docs (CLAUDE.md/journeys). Handle
   as a separate, deliberate pass.

## 7. Sequencing (on approval)

1. Lock D1–D4. 2. Apply renames + drops across `docs/db-v2/`. 3. Add provision
   tables (tables.md) + RLS + storage + migration-map + freeze-checklist. 4. New
   data-entry flows. 5. Reconcile counts + INDEX + memory. 6. Separate pass for
   CLAUDE.md/journeys terminology. SQL stays gated.
