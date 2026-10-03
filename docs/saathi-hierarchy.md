# Saathi network — roles & hierarchy

> Canonical reference for how the SevaPremi field network is structured.
> Last updated: 22 May 2026 · Owner: ajay@10xgrowth.com

This document is the **single source of truth** for Saathi roles. It
supersedes and merges three earlier, partially conflicting versions:

- the locked **hour ladder** (Trainee → Mentor Saathi at
  10/30/100/250/500 h, locked 03 May 2026);
- **blueprint-03 §2** — the `Saathi → … → Steward` tier ladder;
- an external expert's 9-level proposal (Saathi Fellow → Global
  Advisory Circle).

Geography terms used here (`locality`, `area_cluster`, …) are the
**Location Layers** — see [ADR 004](adr/004-location-layers-v2-renames.md)
and [architecture.md §9a](architecture.md).

> **Member-facing level vs. internal axes (25 May 2026).** Every individual
> account is a **SevaSaathi** (see [approach.md §4a](approach.md)) and shows a
> simplified, **manually-granted public level ladder** on its profile —
> **Trainee → Saathi → Senior Saathi → Mentor** (config: `saathi.levels`, see
> [foundations/identity-roles.md](foundations/identity-roles.md) operator-tunables section). That member-facing label is distinct
> from the three operational axes below, which govern the appointed
> **field network**. The public level is granted by editorial; it does not
> auto-compute from the Seasoning hour ladder.

## One identity: Saathi

Everyone in the field network is a **Saathi** — the official, granted,
hybrid field-plus-app community-organiser role. A Saathi is _described_
by three independent axes. They are **not** one ladder.

| Axis              | Question it answers                          | Nature                               | Stored as             |
| ----------------- | -------------------------------------------- | ------------------------------------ | --------------------- |
| **A — Seasoning** | How experienced is this Saathi?              | Personal; _earned_ by verified hours | the Fellowship ladder |
| **B — Mandate**   | What geography or domain do they coordinate? | An _appointment_; endorsed at scope  | a scope assignment    |
| **C — Function**  | What kind of work is this?                   | _Derived_ from A + B                 | not stored — a label  |

A Saathi can be highly seasoned (Axis A) yet deliberately hold only a
single-locality Mandate (Axis B). Widening scope is a separate decision,
never an automatic graduation.

## The network chain (public-facing)

The three axes below are the _mechanics_. The **public face** of the
network — what a recruit sees on a pitch page or an org chart — is a
single **six-tier chain plus an apex advisory body**. It is simply the
Axis-B Mandate ladder, named for people instead of for Location Layers:

| #   | Tier                          | Location Layer            | Span                         | Seat or body |
| --- | ----------------------------- | ------------------------- | ---------------------------- | ------------ |
| 1   | **Seva Saathi**               | Locality                  | ~10k pop / ≥1k members       | person       |
| 2   | **Seva Mentor**               | Area Cluster (one Kendra) | ~10 Saathis ≈ 1 lakh         | person       |
| 3   | **Seva Steward**              | City / District           | one city or district         | person       |
| 4   | **Seva State Wisdom Council** | State                     | one state                    | body         |
| 5   | **Seva Zone Wisdom Council**  | Macro Region              | a multi-state belt (e.g. NE) | body         |
| 6   | **Seva National Council**     | Country                   | the nation                   | body         |
| ✧   | **Global Advisory Circle**    | beyond geography          | diaspora / global experts    | advisory     |

The natural break is at tier 4. **Tiers 1–3 are individual seats** — one
person coordinates one place. **Tiers 4–6 are deliberative councils** —
plural membership, endorsed at scope. That is exactly where Rotary flips
from elected governors to a board, and it keeps blueprint-03's "no
founder fiat" rule intact: councils deliberate, they do not command.

Neighbourhood and Sub-Region (the two intra-unit Location Layers) remain
**operational sub-units** — they get no seat in the public chain. A
metro Sub-Region Anchor is a coordination variant _under_ the Steward,
not a seventh tier.

### Not a command chain — a federated movement

"Reports to" implies a top-down corporate ladder. SevaPremi's network is
the opposite — in line with every civic movement worth comparing to:

- **Tiers 1 → 3** are a _mentoring / coordination_ line: a Saathi is
  **supported and coached by** their Mentor; a Mentor by their Steward.
- **Tiers 4 → 6** are _accountability to a plural body_: a Steward is
  **endorsed by and accountable to** the State Wisdom Council — never
  bossed by one individual.

Councils steward standards, resolve disputes, allocate resources, and
represent their tier upward. They issue no orders to Saathis.

### How other movements are structured

The chain maps cleanly onto well-known federated networks:

| SevaPremi tier         | Rotary                      | Sangh (RSS) geography | Panchayati Raj        | Dairy co-op (Amul)    | Scouting              |
| ---------------------- | --------------------------- | --------------------- | --------------------- | --------------------- | --------------------- |
| Seva Saathi            | Rotarian / club member      | Swayamsevak @ Shakha  | Gram Panchayat member | Village Dairy Society | Scout / Patrol member |
| Seva Mentor            | Club Pres. / Asst. Governor | Mukhya Shikshak       | Sarpanch              | (society chairman)    | Patrol Leader         |
| Seva Steward           | District Governor           | Jilla / Vibhag        | Zila Parishad         | District Milk Union   | District Commissioner |
| State Wisdom Council   | (multi-district set)        | Prant (province)      | State panchayat dept. | State Milk Federation | State / Regional body |
| Zone Wisdom Council    | Rotary Zone → Director      | Kshetra (zone)        | — (no statutory zone) | —                     | Regional tier         |
| National Council       | RI Board / President        | Akhil Bharatiya       | Union ministry        | NDDB (national)       | National Council      |
| Global Advisory Circle | Council on Legislation      | —                     | —                     | —                     | World Scout Movement  |

The two closest precedents are **Rotary** — a member → club → district →
zone → board chain on _elected, fixed terms_ — and the **Sangh
geography** (Shakha → Nagar → Jilla → Prant → Kshetra → Akhil Bharatiya:
the same State → Zone → National shape). **Amul** and **Panchayati Raj**
are the cleanest citations for _why federated beats command_ — both are
bottom-up-owned or separately elected, not a chain of bosses.

> The Sangh row is a **structural** comparison only — the closest Indian
> geographic parallel — not a statement of ideological alignment. In any
> public, investor, or CSR material, lead with **Rotary** and the
> **cooperative (Amul)** model.

## Axis A — Seasoning (the Fellowship ladder)

Per-person progression, earned by cumulative verified hours. Locked
03 May 2026; unchanged.

| Tier           | Verified hours | Meaning                                   |
| -------------- | -------------- | ----------------------------------------- |
| Saathi Trainee | 10 h           | onboarding cohort                         |
| Saathi         | 30 h           | active local organiser                    |
| Senior Saathi  | 100 h          | seasoned                                  |
| Lead Saathi    | 250 h          | expert practitioner                       |
| Mentor Saathi  | 500 h          | Fellowship complete; may co-train cohorts |

The 500-hour Fellowship is unpaid by default; earning starts after
completion (or earlier for a directly sponsored Saathi). "Senior" and
"Mentor" on this axis are **hour milestones** — they are _not_
geographic scope.

## Axis B — Mandate (scope)

What a Saathi is appointed to coordinate. An appointment, endorsed at
the relevant scope (blueprint-03's "no founder fiat" rule). Two kinds.

### Geographic mandate → Location Layers

Maps directly onto the canonical Location Layers:

| Location Layer       | Saathi role                                                       | Typical span                          |
| -------------------- | ----------------------------------------------------------------- | ------------------------------------- |
| Neighbourhood        | — _(fieldwork unit; Trainees embed here; not a coordinator seat)_ | a few streets                         |
| **Locality**         | **Seva Saathi** _(the default mandate)_                           | one locality — ~10k pop / ≥1k members |
| **Area Cluster**     | **Seva Mentor** _(anchors one Kendra)_                            | one Kendra — ~10 Saathis ≈ 1 lakh     |
| **Sub-Region**       | **Sub-Region Anchor** _(metro pilots only; under the Steward)_    | several Kendras inside a metro        |
| **City**             | **Seva Steward** _(urban)_                                        | one city                              |
| **District**         | **Seva Steward** _(rural / admin)_                                | one district                          |
| **State**            | **Seva State Wisdom Council** _(body)_                            | one state                             |
| **Macro Region**     | **Seva Zone Wisdom Council** _(body)_                             | a multi-state belt (e.g. North-East)  |
| **Country**          | **Seva National Council** _(body)_                                | the nation                            |
| _(beyond geography)_ | **Global Advisory Circle** _(advisory)_                           | diaspora / global advisory            |

Most Saathis hold the default Locality mandate. `area_cluster` already
means "block / taluka / gram-cluster" (see the Patdi worked example in
ADR 004) — so one Seva Mentor seat covers what the expert proposal
split across three rungs.

**Seasoning prerequisite (resolves the "Mentor" name clash).** "Mentor"
sits on both axes — _Mentor Saathi_ is the 500-hour Axis-A milestone,
_Seva Mentor_ is the tier-2 Axis-B seat. This is deliberate, not a
collision: **by default a Seva Mentor must be a Mentor Saathi (500 h)** —
the seasoning tier is the prerequisite for the mandate. Credentialed
lateral entrants (Coordinator tier and up) take the seat after a
compressed Fellowship orientation instead.

### Custody mandate (depth / domain, not breadth)

Two roles are _not_ about wider geography — they are deep custody. Both
carry over from blueprint-03. **Neither is the chain's tier-3 Seva
Steward** (a geographic city / district seat) — same word, different
mandate kind:

- **Locality Steward** — deep custody of one blooming site: saturation,
  Saathi-cohort spawning, Kendra growth.
- **Solution Steward** — custody of one Solution Blueprint category;
  a _domain_ mandate, not a geographic one. Requires an Authority Badge.

## Axis C — Function band

A descriptive grouping (the "nature of role"), derived from A + B — not
stored, not a rung:

| Band        | Roles                                                                               |
| ----------- | ----------------------------------------------------------------------------------- |
| Doer        | Saathi Trainee, Seva Saathi                                                         |
| Coordinator | Seva Mentor, Sub-Region Anchor                                                      |
| Steward     | Seva Steward, Locality Steward, Solution Steward                                    |
| Governance  | State Wisdom Council, Zone Wisdom Council, National Council, Global Advisory Circle |

## Entry model — hybrid

- **Default: climb.** A Saathi starts as a Trainee and grows along
  Axis A; a wider Axis-B Mandate is taken on as they are endorsed for it.
- **Lateral entry is allowed at Coordinator tier and above** for
  credentialed people — a retired civil servant, an Authority-Badge
  domain expert, an NGO leader. They still complete a compressed
  Fellowship orientation and must be endorsed at the relevant scope.
- No mandate is appointed by founder fiat. Every step up requires a
  public evidence file and endorsement at scope (blueprint-03 §2).

## Governance bodies and the Think Tank

State Wisdom Council, Zone Wisdom Council, National Council and the
Global Advisory Circle are **deliberative bodies**, not personal badge rungs —
each has plural membership. They are the scoped tiers _between_
blueprint-03 §4's **Local Leaders Forum** (site level) and **Founding
Elders Council** (national / charter level):

```
Local Leaders Forum    — emergent site
   ▼
State Wisdom Council   — state
   ▼
Zone Wisdom Council    — multi-state belt (Macro Region)
   ▼
National Council / Founding Elders Council — national
   ▼
Global Advisory Circle — diaspora / global (advisory only, no scope)
```

The Global Advisory Circle carries **no geographic scope** — SevaPremi's
geography model ends at Country. It is an advisory body only.

**Naming convention (locked 22 May 2026): _Council_ = a governance body;
_Circle_ = an execution group.** "Circle" is already spent on the
execution units (Mission Circle, Local Circle, Action Circle), so every
governance body is a **Council** — which is why the former "National
Wisdom Circle" is now the **National Council**. The sole exception is the
**Global Advisory Circle**: advisory-only, no scope, so it keeps "Circle"
precisely to signal it does not govern.

> Open tension for founder ratification: ADR 004 renamed the geography
> layer "Zone → Macro Region" to remove the Indian-English "zone"
> overload. The **Zone Wisdom Council** reuses "Zone" at the _body_ level
> only — the underlying Location Layer stays **Macro Region**.

## How a person's "level" is expressed

A Saathi's standing is the **pair** (Seasoning tier, Mandate) — e.g.
_"Lead Saathi · Seva Mentor, Upper Dharamshala Kendra"_. There is no single
rung number. When the schema lands (see below), the Mandate is a row in
a scope-assignment table and the displayed role is _derived_ from the
layer of that assignment — never hard-coded.

## The expert proposal → this model

The external 9-level proposal, resolved against this model:

| Expert level             | Resolved as                                                                |
| ------------------------ | -------------------------------------------------------------------------- |
| 1 Saathi Fellow          | Axis A — Saathi Trainee (a progression tier, not a scope)                  |
| 2 Saathi                 | Axis B — Saathi @ Locality ✓                                               |
| 3 Senior Saathi          | folded into Seva Mentor (no distinct layer; the name stays an Axis-A tier) |
| 4 Saathi Mentor          | Axis B — Seva Mentor @ Area Cluster                                        |
| 5 Saathi Steward         | folded into Seva Mentor (`block` = Area Cluster — the same layer as L4)    |
| 6 Regional Steward       | Axis B — Seva Steward @ City / District ✓                                  |
| 7 State Council          | Axis B — Seva State Wisdom Council @ State ✓                               |
| 8 National Wisdom Circle | Axis B — Seva National Council @ Country ✓                                 |
| 9 Global Advisory Circle | governance body; no geographic scope                                       |

Two Location Layers the proposal omitted are added here: **Sub-Region**
(intra-metro coordination — for the Bengaluru / Mumbai / Pune ward
pilots) and **Macro Region** (multi-state belt — the North-East cluster).
The proposal also defined its lower rungs by population band; this model
defines scope by Location Layer and Saathi-count instead, because
`localities` carries no population column.

## Implementation status

This document is **design only**. The Mandate axis needs a scope-
assignment table (`saathi_assignments` — `profile_id`, `locality_id` →
`localities.id`, scope layer, role, term dates), which has a hard
dependency on **P2.2** (the migration that adds `localities.layer`).
Until P2.2 ships, `saathi_applications.locality_text` remains free text
and no hierarchy is enforced in code. A future P2.x plan owns the build.

Operational detail not repeated here — stipend bands, 2-year renewable
terms, revocation by ≥66% vote at scope, the public-evidence-file rule,
the Kendra activation criteria, the cohort curriculum — lives in
[blueprint-03](../.claude/plans/blueprint-03-bloom-anywhere-saathis-stewards.md).

## Related

- [ADR 001 — Location Layers](adr/001-location-layers.md) ·
  [ADR 004 — Location Layers v2](adr/004-location-layers-v2-renames.md) —
  the 9-layer geography this hierarchy maps onto.
- [architecture.md §9a](architecture.md) — Location Layers in the system
  overview.
- [architecture.md](architecture.md) — personas, Authority Badges, Trust
  Scores (three-layer model). Saathi is a granted role layered on the
  10 personas, not one of them.
- [blueprint-03](../.claude/plans/blueprint-03-bloom-anywhere-saathis-stewards.md)
  — cohort model, Kendra spec, Think Tank, stipends, governance detail.
