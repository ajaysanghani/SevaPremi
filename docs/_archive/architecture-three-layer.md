# Three-layer architecture

> Companion to [architecture.md](architecture.md). Optimised for
> contributors building features. Read this before designing new
> entities, routes, or engines.
>
> Version 0.1 · April 2026

---

SevaPremi is a **living ecosystem**, not a static app:

> Problems → attract people → people take roles → trust builds →
> action happens → impact grows.

To make that ecosystem behave consistently, every entity in SevaPremi
exists on three layers.

---

## Layer 1 — Intent (Personas)

**What the user wants to do.** Drives the CTAs the user sees.

| Persona                   | Intent                             |
| ------------------------- | ---------------------------------- |
| Concerned Citizen         | "This is a problem"                |
| Activist / Volunteer      | "I want to help"                   |
| Connector / Mobiliser     | "I'll rally others"                |
| Changeleader              | "I'll lead"                        |
| Domain Expert             | "I'll guide / validate"            |
| Stakeholder Rep           | "I'll respond on behalf of my org" |
| Donor / Funder / CSR Head | "I'll fund"                        |
| Inspiration Curator       | "I'll share what worked elsewhere" |
| Researcher / Journalist   | "I'll document and amplify"        |
| Beneficiary               | "I need help"                      |

A user can hold multiple personas. Personas are self-declared at
sign-up and editable on the profile.

---

## Layer 2 — Trust (Authority Signals)

**Why others should believe or follow.** Drives credibility, weight,
and ranking.

Authority is granted via badges (see CLAUDE.md → Personas, authority
badges, and trust scores). Each badge is domain-scoped — a
`verified_doctor` badge does not transfer trust to civic engineering.

The Trust Engine combines:

- Authority badges held (weighted)
- Endorsements received from authority-bearing users
- Validation history accuracy (did the user's endorsements correlate
  with successful outcomes?)
- Mission success rate (for Changeleaders)
- Local verification rate (for problem reporters)

A user's trust score is computed nightly and cached on
`user_trust_metrics`.

---

## Layer 3 — Action (Engagement Engine)

**What actually happens.** Drives real-world outcomes.

Concrete actions, in rough order of commitment:

- React (like / verify / save / share)
- Comment / discuss
- Add an idea
- Endorse with weight (validate / verify-local / amplify /
  fund-committed)
- Author a Solution Template (anyone can; verified before publish)
- Form an Action Circle from a verified template
- Lead a Subproject inside an existing circle
- Execute a milestone
- Capture a story (success / failure / interim)

---

## How the layers compose — worked example

### Garbage piling near a school in Ward 12

**Step 1 — Problem creation.** A Concerned Citizen reports it. The
system tags location, suggests category (Waste Management),
auto-suggests stakeholders (Municipality, local NGO, school
authority).

**Step 2 — Smart visibility.** The same Problem renders different
primary CTAs by persona:

- Volunteer → "Join cleanup mission"
- Expert (verified_doctor) → "Validate health risk"
- Donor → "Pledge funding"
- Connector → "Mobilise residents"
- Journalist (verified_journalist) → "Cover story"
- Influencer (public_figure) → "Amplify"

One Problem, multiple entry points.

**Step 3 — Trust signals build.** A local doctor (Authority Badge:
`verified_doctor`) endorses with `validate` — kind = "health risk
present, infection probable". A resident endorses with `verify_local`

- photo. A journalist publishes coverage — captured as `amplify`
  endorsement linked to the story URL. A neighbourhood influencer
  shares — also captured as `amplify`.

The Trust Engine recomputes priority. Sum of weighted endorsements +
reactions + recency lifts this Problem in feeds.

**Step 4 — Action Circle.** A Changeleader converts it into an Action
Circle "Clean Ward 12 Garbage Zone", linking the verified Solution
Template "Locality Waste-Cleanup Drive". Defines volunteers needed,
tools, timeline.

**Step 5 — Participation.** Volunteers join. Connector recruits
residents. Donor funds equipment via `fund_committed` endorsement
(non-custody — donor transfers directly to NGO partner). NGO supports
logistics.

**Step 6 — Execution + proof.** Before / after photos uploaded as
mission updates. Beneficiary impact recorded as quantified metrics
(students protected, residents served).

**Step 7 — Trust feedback loop.**

- Participants gain trust score
- Changeleader gains credibility (success_rate ↑)
- Validating expert gains accuracy reputation
- Donor sees real impact on their dashboard
- Mission generates a Success Story
- Solution Template gets one more proven adoption — recommended
  more aggressively to other localities

The system is now smarter for the next problem.

---

## The four engines

### Matching Engine

**Purpose**: show the right problems to the right people.

**Inputs**: viewer's locality, active personas, declared causes,
authority badges, recent activity.

**Output**: ranked feed (problems, missions, inspirations).

**Lives in**: `apps/web/lib/feed/match.ts` (proposed). Uses pgvector
for semantic similarity once content embeddings exist.

**Example**: a `verified_doctor` in Bir sees more health-related
problems near Bir.

### Trust Engine

**Purpose**: decide what is important.

**Inputs**: endorsements (with weights), reactions, AI-detected
urgency signals, media attention, volunteer activity, recency.

**Output**: priority score + visibility ranking on each Problem and
Mission.

**Lives in**: a database view + a nightly `pg_cron` job that updates
`problems.priority_score`. Read by Matching Engine and feed queries.

### CTA Engine

**Purpose**: drive action by surfacing the right next-step button.

**Inputs**: `(viewer, entity, viewer's personas, viewer's authority
badges, entity's stage)`.

**Output**: ordered list of CTAs (label, action, eligibility).

**Lives in**: `apps/web/lib/cta/registry.ts` as a typed config.
Components only render whatever the engine returns — no business
logic in JSX.

### Endorsement Engine

**Purpose**: capture weighted, evidence-bearing approval.

**Inputs**: endorsing user, target post, endorsement kind, evidence
URL, comment.

**Output**: an `post_endorsements` row with computed `weight`. Updates
the target's denormalised endorsement totals. Audit trail in
`audit_log`.

**Lives in**: a server-action helper in
`apps/web/lib/endorsements/grant.ts` (proposed). DB triggers maintain
totals.

---

## Force-multiplier roles (badges, not personas)

Some authority badges are extra-powerful as multipliers:

| Badge                            | Role                 | Impact                            |
| -------------------------------- | -------------------- | --------------------------------- |
| `public_figure` / `media_outlet` | Amplify              | one share = ~10× reach            |
| `verified_lawyer`                | Legal validator      | "This violates municipal law XYZ" |
| `verified_doctor`                | Health validator     | urgency increase                  |
| `verified_journalist`            | Narrative + exposure | external pressure on stakeholders |
| `local_authority`                | Ground trust         | community mobilises faster        |

Badges are _not_ separate personas — they are weight modifiers that
sit on top of personas. A doctor can be a Citizen, an Activist, and a
Changeleader simultaneously, with the `verified_doctor` badge
strengthening their endorsements regardless of the persona context.

---

## What this architecture rejects

- "One feed for everyone." Every persona gets a different feed shape.
- "Reactions are enough." Reactions are signal; endorsements are
  weighted authority. Both exist.
- "Experts gatekeep authorship." Anyone authors templates. Experts
  verify before publish.
- "Disgust counts." Negative public counts get weaponised on civic
  platforms. Concerns route privately to `post_flags`.
- "One canonical funnel." There are 11 entry points that don't start
  with a Problem. See [journeys.md](journeys.md).

---

## Orthogonal axis — Location Layers

Intent / Trust / Action describe **what** the system does. They do not
describe **where** it happens. Geography is a separate, orthogonal axis
with its own canonical vocabulary — the **9 Location Layers**:

> Neighbourhood → Locality → Area Cluster → Sub-Region → City →
> District → State → Macro Region → Country

Defined in [ADR 001](adr/001-location-layers.md), labels refined in
[ADR 004](adr/004-location-layers-v2-renames.md). Universal across
rural / semi-urban / metro pilots — each layer has a stable purpose
that holds in all three contexts. Every locality row carries exactly
one `layer`; every layer maps to (or explicitly excludes) an OSM
`admin_level` so the human and machine axes stay in sync.

**Statutory metro overlays** — NCR, MMR, BMRDA, CMDA, KMDA, HMDA —
do **not** live in the layer enum. They are governance overlays
modelled as a sidecar table per
[ADR 005](adr/005-planning-regions.md). Same reason Reactions ≠
Endorsements: two concepts that look similar deserve two mechanisms.

**How the engines consume geography:**

- **Matching Engine** reads the viewer's active layer (e.g. _"I'm
  looking at Bandra West, Locality"_) and ranks problems / missions /
  inspirations within that layer's polygon, with decay outwards to
  parent layers. Authority-badge weighting (Trust Engine) and CTA
  eligibility (CTA Engine) remain unchanged — they ride on top of
  the layer the viewer is currently in.
- **CTA Engine** uses layer for visibility bounds: citizens act
  bounded to ≤ City; District+ actions surface only to
  Changeleaders / Stakeholder Reps / verified domain experts.
- **Trust Engine** uses layer only for tie-breaking — endorsements
  from inside the affected layer carry slightly more weight than
  same-badge endorsements from outside.

The three conceptual layers (Intent / Trust / Action) and the nine
Location Layers compose: a feature is fully specified only when both
axes are declared. The implementation checklist below adds a layer
column for exactly this reason.

---

## Implementation checklist for a new entity

When adding a new domain entity (e.g. `events`, `inspirations`,
`solution_templates`):

1. Declare its **Intent layer**: which personas care about it? What
   are their primary CTAs?
2. Declare its **Trust layer**: what authority badges grant weight to
   endorsements on this entity? What endorsement kinds apply?
3. Declare its **Action layer**: what concrete actions can be taken,
   in rough commitment order?
4. Declare its **Geography axis**: which of the 9 Location Layers
   does this entity anchor to by default? What is the visibility
   decay rule outwards to parent layers? Is it eligible for a
   Planning Region overlay?
5. Wire the **CTA Engine** entry: register the per-persona CTA map.
6. Wire the **Trust Engine** entry: make the entity's priority score
   include relevant endorsement weights.
7. Add a **Help article** at `/help/<slug>` and reference the term
   via `<HelpAnchor>`.
8. Add a **journey** to [journeys.md](journeys.md) covering at least
   one persona's path through the entity.

If any of those are blank, the entity isn't ready to ship.
