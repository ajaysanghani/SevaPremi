# Blueprint Chapter 07 — Commerce

> Vastra (P1.9), Locality Digest, Marketplace, Patrons, Grants, Seva Hours, Youth income.
> 2026-04-27 · v2.1 · cap 2,000 words · actual ~1,720

---

## 1. SevaPremi Vastra — front-loaded in P1.9

The wedge artefact (Ch 00). Multilingual T-shirts carrying primary-
source-cited quotes in regional scripts.

### Naming + line roadmap

- **P1.9:** T-shirts only. Line name _SevaPremi Vastra_. Five
  launch slogans, five regional-script combinations (Devanagari,
  Tamil, Bengali, Marathi, Gujarati), three sizes (S/M/L) and one
  unisex cut for launch simplicity.
- **P2.5:** Line extension under the Vastra umbrella — _Vastra
  Kurta_ (men's + women's), _Vastra Scarf_, _Vastra Dupatta_. Each
  goes through the slogan editorial gate (§1.3).
- **P3+:** Tote bags, posters, Charter-print art (frame-able).
- **Never under Vastra:** infant clothing (POCSO + Legal Metrology
  complications); tobacco / alcohol / gambling collaborations;
  any item that would require Charter-conflicting marketing copy.

### Pricing tiers

| Tier        | Price (paise) | Includes                                                                                      |
| ----------- | ------------- | --------------------------------------------------------------------------------------------- |
| Standard    | ₹399          | Cotton, single-script, single-color print                                                     |
| Embroidered | ₹599          | Cotton, embroidered slogan, regional script                                                   |
| Heritage    | ₹899          | Khadi or handloom (Mahatma Gandhi NREGA-linked supplier preferred), embroidered, multi-script |

**Print-on-demand** by partner manufacturer (target: a Self-Help
Group or producer cooperative with track record — supplier audit
on labour conditions before MoU). No SevaPremi-held inventory in
P1.9.

### Slogan editorial gate

Every slogan undergoes a **three-stage human gate** before SKU
goes live:

1. _Charter classifier pre-screen_ (Ch 02 AI surface) flags
   political / sectarian / vulgar / blame-amplifying risk.
2. _Editorial review_ — minimum 2 editors, one of whom must be
   from the locality whose script the slogan uses.
3. _Founding Elder spot-check_ — Elders see the slate; can veto
   any slogan; veto is logged.

**Source-citation requirement.** Every slogan carries a
primary-source citation on the inner label (author + work +
section). Anonymous proverbs allowed only when traceable to a
documented oral tradition.

**Trademarking.** Selective — only register slogans where (a)
SevaPremi commissioned the original design, and (b) the underlying
quote is public-domain or licensed. We do not trademark a Kabir
doha or a Tirukkural verse.

### Royalty share

Schema field `vastra_skus.royalty_split_jsonb`:

| Recipient                                                 | Default share           |
| --------------------------------------------------------- | ----------------------- |
| Slogan / design contributor (often youth)                 | 5–15% per unit          |
| Producer cooperative                                      | wholesale margin (~40%) |
| SevaPremi Pvt Ltd                                         | 25–35%                  |
| SevaPremi Foundation reserve (via royalty into nonprofit) | 10%                     |
| Sunset Trust earmark                                      | 5%                      |

### Schema (P1.9 — already declared in Ch 02)

`vastra_slogans`, `vastra_skus`, `vastra_orders`. PII-encrypted
shipping addresses (pgsodium).

## 2. Locality Digest — paid newsletter tiers (P2)

Persona × locality personalisation. Razorpay subscriptions on the
Pvt Ltd entity. Free tier launches with the digest itself; paid
tiers go live only when ≥500 free subscribers per locality.

| Tier            | Price     | Unlock matrix                                                                                               |
| --------------- | --------- | ----------------------------------------------------------------------------------------------------------- |
| Free            | ₹0        | Weekly digest; Saathi-attested updates; helpline numbers; Charter pointer                                   |
| Resident        | ₹99 / mo  | Above + locality-Mission deep-dives + RSVP priority for Kendra events                                       |
| Stakeholder     | ₹499 / mo | Above + Mission Circle data brief + Solution Template adoption alerts + persona-tuned editor digests        |
| Patron-locality | ₹999 / mo | Above + Outcome-Verifier 24-month persistence reports + locality data drops + monthly Three-Mirrors podcast |

**No paid prioritisation of problems / missions / templates** in
the digest. The paid tier unlocks _deeper detail_, never _altered
ranking_. (Anti-list, Ch 10.)

**Cancellation friction:** zero. One-click in-product cancel.
Refund for current period if cancellation is within 7 days of
last charge.

**Schema (P2):** `locality_digest_subscriptions`, `digest_issues`,
`digest_unlock_matrix`. Razorpay webhooks land in
`webhook_events` (idempotency: Razorpay `event_id` per pending
decision in `docs/pending-decisions.md`).

## 3. NGO Circular-Economy Marketplace (P2)

A space where verified NGOs and producer cooperatives list
goods/services that came from a real Mission outcome —
sustainable craft, organic produce, repaired goods, training
slots.

**Commission policy: 0–3% (single-digit), capped.** This is a
discovery + trust layer, not a marketplace tax. Patrons + grants
fund operations.

**Authentic-circular badge.** Listings carry an
`authentic_circular` badge only if:

- Producer is Saathi-attested
- Outcome Verifier has confirmed the underlying mission outcome
- Beneficiary Voice has signed the listing copy
- Charter classifier passes the listing copy and product imagery

**No paid badge promotion.** Badge is earned, never bought.

**Schema (P2):** `marketplace_listings`, `marketplace_orders`,
`authentic_circular_badge_grants`,
`authentic_circular_badge_revocations`.

**Buyer protection:** standard 7-day return; producer cooperative
has 30 days to ship; Razorpay escrow holds funds until
delivery-confirmed. Refunds flow Pvt Ltd (not Foundation) per
non-custody Charter line.

## 4. Patron Think Tank — revenue model

Patrons pay annual membership for _strategic guidance role_ and
_early access_ to the Wisdom Compass internal output (P2+, gated).
**Patrons get voice, not vote** (Power-Asymmetry Rule, Ch 08
preview). Patrons cannot direct Solution Templates, cannot pre-
empt Charter, cannot influence Awards.

| Patron tier | Annual fee | Receive                                                                                                            |
| ----------- | ---------- | ------------------------------------------------------------------------------------------------------------------ |
| Lokpriy     | ₹1,00,000  | Quarterly briefing; Annual Summit attendance; Patron-name on `/patrons` page; Locality Digest Patron-locality tier |
| Hridayapriy | ₹5,00,000  | Above + 1-on-1 with editorial each quarter + Wisdom Compass internal access + Annual Summit speaker slot           |
| Dharmapriy  | ₹15,00,000 | Above + dedicated Saathi liaison + locality-of-choice quarterly retreat host + Sunset Trust founding-donor seat    |

**Patron cap:** no single Patron exceeds 25% of annual Patron
revenue. Avoids capture risk. Schema enforces at insert time.

**Patron exit:** any Patron can revoke at end of term; no
clawback; status removed from `/patrons` within 30 days.

**Schema (P2):** `patrons`, `patron_subscriptions`,
`patron_briefings`, `patron_concentration_check_view` (materialised).

## 5. CSR — Mission Circle level only

**SevaPremi Foundation does not receive CSR directly.** This is
the org-level firewall (Charter §4 line + Ch 08 P-P-N-C cap rule).

**CSR reaches the work via Mission Action Circles** as one of the
four P-P-N-C participation types (Public / Private / NGO /
Community). CSR money flows into the Mission Circle's NGO
delivery partner under standard 80G receipts; SevaPremi takes no
custody.

**Cap rule:** within any one Mission Circle, Private (CSR +
corporate) participation ≤ **40% of total resourcing** (financial

- in-kind valued). Public (government) ≤ 20% soft / 25% hard
  (Ch 08). Combined Public + Private ≤ 60%, leaving ≥40% to
  Community + NGO. Concentration ceiling preserves Power-Asymmetry.

**Public ledger:** every Mission Circle's CSR participation
disclosed publicly within 30 days, including amounts, named
corporate sponsor, and the deliverables financed.

## 6. Year-1 grants application list

**Private foundations only.** No government grants to the org
(Charter §4 line). Year-1 priority targets:

| Foundation                     | Fit                                       | Range (estimate) |
| ------------------------------ | ----------------------------------------- | ---------------- |
| Rohini Nilekani Philanthropies | Civic-tech alignment; coalition portfolio | ₹50L–₹2Cr        |
| Omidyar Network India          | Civic-tech, govtech, locality-platforms   | ₹50L–₹3Cr        |
| Skoll Foundation (US)          | Social-entrepreneurship pattern fit       | $250k–$1M        |
| Co-Impact                      | Collaborative philanthropy; multi-funder  | ₹2–10Cr          |
| EdelGive Foundation            | Collaborative + capacity-building         | ₹25L–₹1Cr        |
| ATE Chandra Foundation         | Community / cooperative-aligned           | ₹25L–₹1Cr        |
| Bhavishya Bharat               | Civic engagement                          | ₹10L–₹50L        |

**Year-2+ candidates** (not Year-1): Tata Trusts, Azim Premji
Philanthropic Initiatives, Bill & Melinda Gates Foundation India,
Ford Foundation India, MacArthur India, Hewlett Foundation,
Mastercard Foundation India.

**Excluded** (Charter / brand-conflict reasons): Open Society
Foundations (political-association optics), Reliance Foundation
(CSR rather than philanthropy + scale-asymmetry), tobacco /
alcohol / gambling-affiliated funds.

**Schema (P3):** `grant_applications`, `grant_awards`,
`grant_reports`. Each application is editorially-reviewed before
submission to ensure Charter alignment.

## 7. Seva Hours — earned ledger

Seva Hours are credit earned through verified contribution
(Saathi field-time, Solution-Template authoring, Outcome-Verifier
attestation, Beneficiary Voice panel sittings, Saathi-Care pod
facilitation). They are **not money.** They are not a currency.
They cannot be exchanged for cash, ever.

**Earnable rates** (sample — full table in
`packages/db/src/seed/seva-hours-rates.ts`):

| Activity                                            | Hours earned |
| --------------------------------------------------- | ------------ |
| Saathi field-day (verified)                         | 4 hours      |
| Solution Template draft (accepted)                  | 8 hours      |
| Outcome Verifier 12-month attestation (per mission) | 6 hours      |
| Beneficiary Voice panel sitting                     | 3 hours      |
| Mediation case (Tier 1 closed)                      | 4 hours      |

**Redeemable against:**

- Vastra (1 hour = ₹150 credit)
- SevaPremi membership (1 hour = ₹100 credit)
- Academy paid tiers (1 hour = ₹120 credit)
- Donated-to-Foundation (1 hour = ₹100 credit, with 80G receipt
  as donation in cash equivalent — verified with CA before launch)

**Never redeemable against:** Marketplace cash-out (anti-launder
guardrail); patron-tier upgrades (Patrons must pay cash to keep
Patron-status integrity); govt-CSR fast-lane (Charter firewall).

**Anti-gaming:** Outcome Verifier verifies Seva Hours earned at
mission close; manufactured-hours patterns flagged by AI anomaly
detection.

**Schema (P3):** `seva_hours_ledger (id, user_id, kind,
hours_earned, source_entity_type, source_entity_id, earned_at,
verified_by, redemption_id_nullable, status)`.

## 8. Youth income payout flow

Operationalises Ch 03 §6 youth income lanes.

**Under-18 flow:**

1. Parental consent record stored in `consent_receipts` (POCSO
   audit-trail).
2. Earnings flow to a guardian-supervised account (linked at
   onboarding).
3. PAN exempt below ₹2.5L annual.
4. Public profile suppresses identity (no surname, no face image,
   no school name).

**18–25 flow:** standard contributor agreement; PAN required if
earnings > ₹2.5L annual; TDS where applicable (Pvt Ltd handles).

**Schema (P3):** `youth_payouts (id, user_id, source_kind,
amount_paise, paid_at, parental_consent_record_id, pan_status,
tds_deducted_paise)`.

## 9. SevaPremi membership wallet — non-custody for donations

**Wallet** holds _only_: paid memberships, paid Patron tiers, paid
Locality Digest, paid Academy tiers, Vastra purchase Pvt-Ltd
revenue, Marketplace commission. **Never** donation pass-through.

Donations flow donor → NGO directly via Razorpay's NGO-payee
flow with `donation_referrals` tracking the referral, never
custody. Charter §4 line.

**Schema:** existing `wallets`, `transactions`,
`donation_referrals` (per `docs/data-model.md` and CLAUDE.md
Non-custody section).

---

## Decisions for Ajay (Chapter 07)

**D-07-1 · `before-P2`** — Approve the **Year-1 grants priority
list** (Rohini Nilekani Philanthropies, Omidyar Network India,
Skoll, Co-Impact, EdelGive, ATE Chandra, Bhavishya Bharat) and
the explicit **exclusion list** (Open Society Foundations,
Reliance Foundation, tobacco/alcohol/gambling-affiliated). Or
specify additions / removals.

---

### 3-line summary

- Vastra ships in P1.9 (T-shirts, three tiers ₹399 / ₹599 / ₹899, three-stage human slogan gate, royalty split with youth contributors and producer cooperatives, 10% Foundation reserve + 5% Sunset Trust earmark per unit), with Vastra Kurta / Scarf / Dupatta extensions deferred to P2.5.
- Locality Digest free tier P2 with paid tiers (₹99 / ₹499 / ₹999) unlocking deeper detail never altered ranking; Marketplace P2 with single-digit commission and earned-only `authentic_circular` badge; Patrons annual at ₹1L / ₹5L / ₹15L with no-vote / 25% concentration cap; CSR at Mission-Circle level only with org-level firewall.
- Year-1 grant targets named (7 private foundations, no government); Seva Hours earnable ledger redeemable against Vastra / membership / Academy / Foundation donation but never Marketplace cash-out; Youth income flow POCSO-compliant under-18 + standard 18–25 with PAN/TDS where required.
