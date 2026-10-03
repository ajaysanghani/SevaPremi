# Saathi 100-hour portfolio — the public evidence file

> How a Saathi documents their first 100 verified hours — the artifact that
> earns the **Senior Saathi** tier and an Authority Badge.
> Last updated: 14 Jun 2026 · Owner: ajay@10xgrowth.com

At **100 verified hours** a Saathi reaches **Senior Saathi** on the
[Seasoning ladder](saathi-hierarchy.md#axis-a--seasoning-the-fellowship-ladder).
The platform's rule is that _"every step up requires a public evidence file and
endorsement at scope"_ ([saathi-hierarchy.md](saathi-hierarchy.md#entry-model--hybrid)).
This document is the **model for that evidence file**: part template, part worked
example. It is reusable at every tier — 100h is simply the first milestone with
enough on it to show.

It is the **Proof layer** of the [skill-tracks system](saathi-skill-tracks.md).

> **Note.** The **SevaSaathi Fellowship** (the full **500h** programme + its
> **paid-membership** model) is a separate founder spec, still pending. This doc
> covers only **how a Saathi documents progress** — it stays compatible with
> whatever delivery model the Fellowship spec sets. **SwaVikas** is the
> platform-wide learning surface for all users, not the Saathi container.

---

## The 1·1·1 immersion model

We ask a Saathi to go **deep, not wide**. The shape is a "T" laid over real
ground:

```
            ONE LOCATION  ── map ALL its problems  (breadth: the horizontal bar)
                 │
            ONE PROBLEM   ── deep immersion         (depth: the vertical bar)
                 │
            ONE SECTION   ── operate one SevaPremi unit as your vehicle + revenue
                 │
            FEW SKILLS    ── 2–3 to master, proven through the work above
                 │
            REVENUE GOAL  ── a concrete, attributable target on that unit
                 │
            PROOF         ── baseline → endline, published work, endorsement
```

Why each constraint:

- **One location** — you cannot understand a place by sampling ten. Adopt one locality / neighbourhood and map _every_ problem in it. Breadth of empathy, narrow geography. (Trainees embed at the [Neighbourhood](saathi-hierarchy.md#geographic-mandate--location-layers) layer.)
- **One problem** — pick a single problem in that location for deep immersion. This is your north-star: [Problem → Ideas → Solution Blueprint → Mission → Story](community/problems-solutions-stories.md).
- **One section** — choose one [unit](INDEX.md#units-8-revenue-units) as your home base and vehicle. The unit is _how_ you act on the problem and _how_ you create revenue — they should be the same engine, not two errands.
- **Few skills** — 2–3 skills from your [track](saathi-skill-tracks.md#3-six-fellow-tracks-11-with-the-domains), demonstrated through the location/problem/unit work — not studied in the abstract.
- **Revenue goal** — a number. See the integrity note below.
- **Proof** — measured, published, endorsed. Covered in every section.

> **Revenue ≠ custody of donations.** Under [hard rule 6](../CLAUDE.md), SevaPremi
> does **not** hold donated funds. "Revenue" here means **SevaPremi-unit
> revenue** a Saathi can legitimately attribute — memberships sold (₹365),
> Kendra / SevaShop commission, event fees, course fees, merchant onboarding —
> **plus** _beneficiary income enabled_ (e.g. an SHG's new earnings), tracked
> separately as impact. Never count donated money as your revenue.

---

## The template

Copy this into your public evidence file and fill every section. Keep it on a
public, shareable URL (your profile, a Story, or a doc you link from both).

### 0 · Identity & track

- **Name · profile URL · home locality**
- **Track** (e.g. Seva Growth Fellow) and the **Authority Badge** you are working toward
- **Mentor** (your Seva Mentor / SevaMentor pairing) who will endorse this file

### 1 · One location

- The locality / neighbourhood you adopted, with its [canonical path](foundations/geo-localities.md)
- **Problem map** — every problem you found, even the ones you didn't take on (a short list is fine). This proves breadth.
- **Stakeholder map** — key personas, local orgs, existing Saathis, who holds what.

### 2 · One problem (deep immersion)

- The single problem you chose and _why_ (link the platform Problem record)
- **Baseline (hour 0)** — the measurement that proves the starting state
- What you tried — Ideas → the Solution Blueprint you backed → the Mission/Action Circle
- **Endline (hour 100)** — the same measurement, after. This delta is your headline.

### 3 · One section (your unit)

- Which unit, and _why it is the right vehicle for this problem_
- What you operated / built on it (concrete: orders fulfilled, events hosted, modules authored…)

### 4 · Skills mastered

- The 2–3 skills, each with **the artifact that proves it** (a link, not a claim)
- The Fellowship courses you completed (with certificate IDs)

### 5 · Revenue goals & results

- The target you set at hour 0, and the actual at hour 100 (table)
- Split: **platform revenue attributed** vs. **beneficiary income enabled** (impact)

### 6 · Proof of success

- The baseline→endline delta (the headline number)
- Links to every published artifact (Stories, listings, dashboards, reels)
- **Hours ledger** (§ below) — every hour backed by a system record
- **Endorsement** — your Mentor's sign-off at scope (required; no founder fiat)

### 7 · What didn't work

- A **Failure Story** is welcomed, not penalised — it is an explicit
  [north-star endpoint](community/problems-solutions-stories.md). Document what
  you'd do differently. This section is a maturity signal, not a confession.

### 8 · Next 100 hours

- What deepens (same location/problem) vs. what widens (a mandate step, a second skill)

---

## Hours must be verifiable

100 "hours" is only credible if each is backed by a platform record. Map your
ledger to system artifacts:

| Source of hours                    | Backing record                                                  |
| ---------------------------------- | --------------------------------------------------------------- |
| Fellowship / SwaVikas courses      | `course_completions` + certificate ID                           |
| SevaMilan events hosted / attended | `attendance_records` → certs (auto-credits seasoning hours)     |
| SevaShop / Kendra ops              | console logs (goods-receipt, fulfilment, ledger reconciliation) |
| AI / tooling missions              | accepted `ai_suggestions` rows (human-accept timestamp)         |
| Content published                  | the live URL + its publish timestamp                            |
| Fieldwork / surveys                | the baseline/endline instrument + dated entries                 |
| Mentoring / circle activity        | logged sessions / Action Circle records                         |

Unverified self-reported hours don't count toward the ladder.

---

## Worked example — Senior Saathi at 100h

> Illustrative. Names and numbers are an example of the _shape_ of a good file.

**0 · Identity** — _Meera Thakur · /u/meera-dha · Upper Dharamshala.
Track: Seva Growth Fellow → `verified_seva_partner`. Mentor: the Upper
Dharamshala Kendra anchor (Seva Mentor)._

**1 · One location** — Upper Dharamshala (McLeod Ganj + Bhagsu).
_Problem map:_ monsoon plastic in the market drains; **off-season income
collapse for a women's SHG**; tourist-season price gouging; no local recycling
pickup. _Stakeholders:_ the 12-family SHG, two guesthouse owners, the existing
locality Saathi, one panchayat ward member.

**2 · One problem** — _The woollens-and-preserves SHG earns only in the 4-month
tourist season; off-season household income is near zero._

- **Baseline (hour 0):** off-season income ≈ ₹0–2,000 / family / month.
- **What she tried:** Idea → list the SHG's products year-round on SevaShop, fulfilled from the new Kendra → backed a Solution Blueprint ("hyperlocal consignment for seasonal SHGs") → ran it as an Action Circle subproject.
- **Endline (hour 100):** ~₹1,08,000 in off-season orders over 90 days ≈ **₹3,000 / family / month of new income**.

**3 · One section** — **SevaShop + the Upper Dharamshala SevaKendra.** The right
vehicle because it directly converts the problem (no market) into the solution
(a year-round channel). She helped seed the Kendra and onboarded the SHG as its
**first EcoMerchant on consignment**.

**4 · Skills mastered** —

1. _Business Development / Partnerships_ — proof: signed `merchant_agreement` with the SHG.
2. _Storytelling / Content_ — proof: published EcoMerchant story page + product shoots.
3. _Operations_ — proof: 90 days of goods-receipt + COD-ledger reconciliation, zero unreconciled cash.
   Fellowship: Seva Foundations + Growth track (4 modules, certs on file).

**5 · Revenue goals & results** —

| Metric                                  | Target (h0) | Actual (h100)  |
| --------------------------------------- | ----------- | -------------- |
| EcoMerchants onboarded                  | 1           | 1 ✓            |
| Kendra GMV (90 days)                    | ₹1,00,000   | ₹1,20,000      |
| SevaPremi commission (10% consignment)  | ₹10,000     | ₹12,000        |
| New ₹365 members from events            | 40          | 40 (₹14,600)   |
| **Platform revenue attributed**         | ~₹12,000    | **~₹12,500**   |
| **Beneficiary income enabled** (impact) | —           | **~₹1,08,000** |

**6 · Proof of success** — headline: _off-season SHG income from ≈₹0 →
₹3,000/family/month._ Links: the merchant story page, the GMV dashboard, 4
SevaMilan awareness events (attendance certs), the published **Success Story**.
**Endorsed** by the Kendra-anchor Seva Mentor.

**Hours ledger (= 100h):**

| Activity                                           | Hours   | Backing                          |
| -------------------------------------------------- | ------- | -------------------------------- |
| Fellowship: Foundations (10) + Growth modules (15) | 25      | completion certs                 |
| SevaMilan: 4 awareness events                      | 12      | attendance certs                 |
| SevaShop ops: receipt + fulfilment + ledger        | 28      | console logs                     |
| Merchant onboarding + content (story, shoots)      | 20      | `merchant_agreement` + live URLs |
| Fieldwork + baseline/endline survey                | 15      | dated survey entries             |
| **Total**                                          | **100** |                                  |

**7 · What didn't work** — COD returns spiked in week 6 (sizing on woollens);
fixed with a size chart on the listing. Documented as an interim note toward a
Failure→learning Story.

**8 · Next 100 hours** — _deepen:_ add 2 more SHGs to the same Kendra (toward a
Lead Saathi capstone); _widen:_ begin the Locality Steward evidence file.

---

## Related

- [saathi-skill-tracks.md](saathi-skill-tracks.md) — the five-layer system this is the proof for.
- [saathi-hierarchy.md](saathi-hierarchy.md) — the hour ladder + the public-evidence-file / endorsement rule.
- [community/problems-solutions-stories.md](community/problems-solutions-stories.md) — the north-star flow the "one problem" rides.
- [community/stories.md](community/stories.md) — Success / Failure Story formats.
- [units/sevashop.md](units/sevashop.md) · [units/sevakendra.md](units/sevakendra.md) — the worked example's vehicle.
