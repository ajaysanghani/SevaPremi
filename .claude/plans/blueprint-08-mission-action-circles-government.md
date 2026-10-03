# Blueprint Chapter 08 — Mission Action Circles + Government Engagement (P-P-N-C)

> Public + Private + NGO + Community. Caps. Org-level firewall. Public ledger. Apolitical lock.
> 2026-04-27 · v2.1 · cap 2,000 words · actual ~1,250

---

## 1. The P-P-N-C model

A **Mission Action Circle** (the governance unit on top of an
existing `mission_circles` row) has four stakeholder types:

| Type          | Examples                                                   | What they bring                                 |
| ------------- | ---------------------------------------------------------- | ----------------------------------------------- |
| **P**ublic    | Panchayat, ward office, district admin, line ministry desk | Authority, schemes alignment, regulatory access |
| **P**rivate   | Corporates, CSR teams, MSMEs, social-impact investors      | Funds (via NGO partner), in-kind services       |
| **N**GO       | Vetted delivery partners (FCRA + 80G + audit)              | Implementation rails, donation custody          |
| **C**ommunity | Saathis, beneficiaries, Local Leaders Forum, residents     | Ground-truth, mediation, mobilisation, consent  |

The Community type **is not optional**. A Mission Action Circle
that lacks Community participation is not a Mission Action Circle;
it is a project. The schema enforces this — see §4.

## 2. Power-Asymmetry Rule applied

In any conflict between higher-trust-weight and lower-trust-weight
participants:

- **Factual questions** (did the well get built? did the metric
  hold at 12 months?) → **evidence + validators decide.** No
  stakeholder type can override factual evidence.
- **Value questions** (should we accept this CSR donation? should
  we extend the mission?) → **community process decides.**
  Mediation → editorial → Founding Elders, in that order.

Public + Private + NGO stakeholders **never** get factual or
value-deciding authority. They get voice (a structured channel to
contribute), they get presence at deliberations, they get visible
attribution — they do not get vote on outcomes.

**Voting weights (when consensus fails and a vote is needed):**

| Type      | Vote weight                                                              |
| --------- | ------------------------------------------------------------------------ |
| Public    | 0 (voice only; cap §3 applies to participation, not vote)                |
| Private   | 0 (voice only; cap §3 applies)                                           |
| NGO       | 1 (one vote per Mission Circle, regardless of how many NGOs participate) |
| Community | 3 (Saathi + Beneficiary Voice + Local Leaders Forum representative each  |
|           | get 1 vote independently)                                                |

A simple-majority among the votable seats decides; ties fall to
the Local Leaders Forum representative.

## 3. Government participation caps (P)

**Soft cap: 20%.** Hard cap: **25%.** Measured per Mission Circle
(not platform-aggregate). Includes financial _and_ in-kind
participation valued at fair-market rates.

If the running total of Public participation crosses 25% during
a mission, the mission must either (a) reduce / decline the
incoming Public contribution, (b) raise additional non-Public
participation to dilute below 25%, or (c) pause and seek a
Founding-Elder review for a one-time exception.

**Combined caps:**

- Public + Private ≤ 60% of total resourcing per Mission.
- Community + NGO ≥ 40% of total resourcing per Mission.

These keep the work ground-anchored even when the cheque sizes
lean institutional.

**Schema (P3):** `pp_n_c_stakeholder_participation (mission_id,
kind, participant_id, contribution_value_inr,
contribution_kind, recorded_at, valued_method)`,
`government_participation_caps_log (mission_id, snapshot_date,
running_pct, threshold_breached, action_taken)`.

A nightly `pg_cron` job recomputes per-mission percentages and
auto-flags any mission within 5% of the soft cap.

## 4. Schema constraint enforcing Community participation

```sql
-- (P3 migration sketch)
alter table mission_action_circles add constraint community_required
check (
  exists (
    select 1 from pp_n_c_stakeholder_participation pp
    where pp.mission_id = id and pp.kind = 'community'
  )
);
```

A trigger enforces this at mission-launch time (DDL constraint
sketch above expressed as a trigger because of the existence
subquery — final implementation TBD by the database PR).

## 5. Resource-pooling rules

- **NGO holds custody.** Funds flow donor → NGO under Razorpay
  NGO-payee flow. SevaPremi never custodies. Charter §4 line.
  In-kind contributions are documented in
  `pp_n_c_stakeholder_participation` with valued-method (e.g.,
  market-rate, vendor-quote, donor-attested).
- **Editorial-attested receipts.** Every contribution > ₹50,000
  carries an editorial-attested receipt referenced in the audit
  log. Reduces mis-attribution and dummy-contribution risks.
- **No paid prioritisation.** Higher contribution does not move a
  Mission to the top of a feed (anti-list, Ch 10).

## 6. Exit conditions

A stakeholder may exit a Mission Action Circle:

- **Voluntarily** with 30 days' notice (Public, Private), or 14
  days for NGO + Community.
- **Triggered** if the stakeholder violates Charter (sectarian
  framing, perpetrator-naming, paid-priority demand, etc.). Founding
  Elders can declare a stakeholder ineligible at any time.
- **Automatic** if soft cap breached and stakeholder declines to
  reduce contribution.

Exit is logged in
`pp_n_c_exits (mission_id, participant_id, kind, reason,
exited_at)`.

## 7. Open Government Data integration

Public datasets are _the_ unfair advantage Mission Action Circles
bring to a problem.

**Source allow-list (Year 1):**

| Source                             | Examples                                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------------------------- |
| `data.gov.in`                      | National Open Data Platform — schemes, census, surveys                                    |
| MyGov                              | Citizen consultation + scheme dashboards                                                  |
| NITI Aayog                         | SDG India dashboards, Aspirational Districts data                                         |
| Ministry portals                   | Health, Education, Rural Development, Jal Shakti, etc.                                    |
| District administration dashboards | Per-district public dashboards where available                                            |
| Census of India                    | 2011 census + 2024 update (when released)                                                 |
| Election Commission of India       | Constituency boundaries (for locality-tree alignment only — never for political analysis) |

**Attribution rule** (in `packages/ui/<DataAttribution>` component):
every reference to a public dataset shows: dataset name + source
URL + version + retrieval date + license. Anti-laundering — no
public dataset goes into a Mission Circle brief without that
provenance block.

**Schema (P3):** `og_dataset_references (id, mission_id,
source_url, dataset_name, version, retrieved_at, license)`.

**Refresh discipline:** `pg_cron` nightly checks each
referenced source URL is still reachable; broken links surface to
editorial.

## 8. Org-level firewall — SevaPremi takes no government revenue

**The SevaPremi Foundation does not accept government grants,
MoUs, or paid services at the org level.** This protects
independence and prevents _de facto_ sectoral capture.

**Government participates only inside Mission Action Circles**,
under §3 caps. The CSR-equivalent for government is _line-item
funding routed through an NGO delivery partner_ — same flow as
Private + Public above.

**The two narrow exceptions** (still no money to org, just
collaboration):

1. **Open data partnerships.** SevaPremi may sign a _non-financial_
   data-sharing MoU with a state government or central ministry
   to ingest a public dataset more efficiently. No money flows.
   Only data flows. The MoU is editorially-reviewed for
   Charter alignment and published.
2. **Compliance liaison.** Standard regulatory interactions
   (DPDP Officer registrations, IT Act intermediary safe-harbour
   filings, FCRA submissions). These are filings, not partnerships.

Schema: `government_collaboration_log (id, kind, body_name,
mou_url, signed_at, charter_review_status, public_disclosure_url)`.

## 9. Apolitical lock + election-period non-acceleration

**Apolitical lock:** SevaPremi does not endorse parties, candidates,
or elections. Editorial neutrality enforced. No election-period
campaign acceleration on any owned channel. Charter classifier
flags political-affiliation copy at draft time.

**Election-period non-acceleration rule:**

- During Election Commission-declared model code of conduct
  windows in any state where SevaPremi has an emergent site:
  - No Mission Circle launches that involve a candidate or party
  - No SevaThon hosted in a constituency during MCC
  - No Patron sponsorship publicly announced during MCC
  - No Vastra slogan slate released that quotes a contemporary
    politician
- The Charter classifier auto-flags any draft that names an active
  candidate or party (current cycle) for editorial + Founding
  Elder review.

Schema: `election_window_blackouts (state_code, mcc_start,
mcc_end, source_url)`.

## 10. Public ledger of government participation

Every Mission Circle's government-stakeholder participation is
disclosed publicly within 30 days at
`/[locale]/missions/[slug]/ppnc-ledger`. Disclosure includes:

- Amount (₹ + valued in-kind)
- Body / department name
- Named officials (where they consent — privacy default is
  _body name only_ unless the official opts in)
- Deliverables financed
- Outcome-Verifier checkpoints scheduled

The ledger is Markdown rendered server-component, backed by
`pp_n_c_stakeholder_participation` filtered for `kind='public'`.

## 11. Power-asymmetry stress test — worked example

A district magistrate offers a Mission Circle ₹15 lakh out of
₹40 lakh total budget (37.5% Public participation). Action:

1. Cron job at 02:00 IST flags soft-cap breach (>20%).
2. Saathi Ops Lead notified next morning.
3. Mission Circle's Saathi facilitator surfaces three options to
   the Community + NGO:
   a. Reduce Public to ₹8L (20%)
   b. Raise additional non-Public to bring Public below 25% (e.g.,
   Patron sponsorship of ₹20L raises total to ₹60L; Public
   now 25%)
   c. Pause and request Founding-Elder one-time exception
4. Decision logged in `government_participation_caps_log`.
5. Public ledger updated within 30 days.

The point of the cap: when government money offers itself
disproportionately, the Mission must _re-balance_, not absorb.

---

## Decisions for Ajay (Chapter 08)

_(None for this chapter — defaults stand.)_

The two confirmable defaults: 20% / 25% Public caps and the
Public+Private ≤ 60% combined cap follow directly from the
Power-Asymmetry Rule already in Charter (Ch 01 §4). The
allow-list of OGD sources and the apolitical lock are operational
expressions of Charter lines. A new decision request would be
ceremonial.

---

### 3-line summary

- P-P-N-C Mission Action Circles require the Community type by schema constraint; voting weights Public/Private = 0, NGO = 1, Community = 3 (Saathi + Beneficiary Voice + Local Leaders Forum each = 1) with simple-majority decisions falling to Local Leaders Forum on ties.
- Government participation caps 20% soft / 25% hard per Mission, Public + Private ≤ 60% combined, automatic detection by `pg_cron` job; org-level firewall keeps government revenue out of SevaPremi entity entirely; only narrow non-financial data MoUs and compliance liaison permitted at org level.
- Open Government Data attribution mandatory (dataset + URL + version + retrieval date + license) with anti-laundering rule; election-period non-acceleration auto-blocks Mission launches and slogan releases during Election-Commission MCC windows; public ledger of every Mission's government participation published within 30 days.
