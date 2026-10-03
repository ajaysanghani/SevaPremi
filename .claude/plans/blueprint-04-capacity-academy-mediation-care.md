# Blueprint Chapter 04 — Capacity Layer

> Academy, Play, Mediation, Beneficiary Voice, Reformed-actor pathway, Disability, Outcome Verifier, Saathi Care.
> 2026-04-27 · v2.1 · cap 2,000 words · actual ~1,830

---

## 1. SevaPremi Academy — six dimensions

The Academy is **how we cultivate wholeness**. Six dimensions,
each owned by an editorial track lead and a Solution Steward (Ch 03).

| Dimension         | What it teaches                                                         | Authority Badge certified                             |
| ----------------- | ----------------------------------------------------------------------- | ----------------------------------------------------- |
| Physical          | Public-health basics, nutrition, sanitation, sport, first aid           | `verified_doctor` co-author                           |
| Financial         | Personal finance, cooperative finance, micro-credit ethics, FCRA basics | `verified_chartered_accountant` (P2 badge)            |
| Relational        | Mediation, conflict resolution, community organising, grief, marriage   | `verified_mediator` (P2 badge)                        |
| Spiritual / inner | Practices across traditions; explicitly non-doctrinal                   | Editorial-only attribution                            |
| Potential         | Vocational craft, design, code, agriculture, creative arts              | Domain-expert co-author                               |
| Ecological        | Watersheds, soil, biodiversity, climate adaptation, energy              | `verified_engineer` / `verified_ecologist` (P2 badge) |

**Tracks** (free) deliver the foundational module; **Tiers** (paid)
add cohort + certification + mentorship.

| Tier          | Price                                  | Format                                                                           |
| ------------- | -------------------------------------- | -------------------------------------------------------------------------------- |
| Foundation    | Free, voice-first, Bhashini-translated | Self-paced; 8–15 modules; quiz-based completion                                  |
| Cohort        | ₹999 / track                           | 6-week cohort; 2 live sessions; peer feedback                                    |
| Certification | ₹2,499 / track                         | Includes Authority-Badge-certified assessment (P2+ once badge taxonomy expanded) |
| Mentor        | ₹4,999 / track                         | Cohort + 4 1-on-1 sessions with a Solution Steward                               |

**Voice-first by construction.** Every Foundation module ships
with a Bhashini-narrated audio version (10 launch languages). Tap-
to-translate on every text panel. PWA caches modules for offline
playback on India 4G.

**Authority Badge certificates** (P2.5 onward). Completing the
Certification or Mentor tier _and_ passing a Solution-Steward
assessment grants a domain-scoped credential that updates the
learner's `authority_credentials` row. Badges expire after 3 years
unless refreshed (matches the underlying credential's real-world
shelf life).

**Free-tier-first launch rule.** Paid tiers go live only after
the free Foundation hits **1,000 enrolments** in the relevant
track. Avoids premature monetisation; ensures every paid module
has a free entry path.

**Schema (P4):** `academy_tracks`, `academy_modules`,
`academy_enrolments`, `academy_completions`,
`academy_certifications`, `academy_mentor_pairings`. Already-
existing: `authority_credentials` (extended with `source_track_id`).

## 2. Play — five named board games

Wholesomeness needs craft. Board games externalise SevaPremi's
mental models without requiring screen time, and they're a
physical artefact alongside Vastra. Five, designed for ages 12+,
playable in 30–60 minutes, **everyone-wins scoring**.

| Game                  | Mechanic teaches                                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Mission Circle**    | Forming a team, allocating subprojects, balancing P-P-N-C stakeholder participation under Power-Asymmetry rules                |
| **Locality**          | Playing 5 archetypes (spiritual / NE / rural / metro / tier-2) and discovering how the same problem reads differently in each  |
| **Wisdom Compass**    | Drawing tension cards from primary-source quotes; discussing without resolving — the game has _no winner_; only insight tokens |
| **Crisis**            | A 30-minute timed cooperative scenario for community-radio, hospital, or flood; players coordinate roles; debrief as the win   |
| **Solution Template** | Adapting a base template across three localities and submitting to a Beneficiary Voice "validator" card                        |

**Publishing model.** Print-on-demand at ₹599–₹1,299 per game;
royalty share to the youth designers (Ch 03 §6) and any
domain-expert co-author. PDF "print at home" version free under
Creative Commons BY-NC-SA. Source files released to The
SevaPremi Public Trust on Sunset.

**Expressive competitions.** Annual _SevaPremi Play Cup_ (P3+)
runs school + college brackets. Scoring: every team produces a
Mission Circle pitch on a real local problem; the winner is _not_
the highest score — it is the team whose pitch the **Beneficiary
Voice panel** rates highest _and_ whose other-team feedback rates
most generous. Three winners every year; everyone wins something
real (a craft prize, recognition, a Solution Template authoring
slot, a youth-income invitation).

## 3. Mediation & conflict resolution protocol

**Three-tier escalation:**

| Tier                    | Who handles                                       | Time-to-respond SLA |
| ----------------------- | ------------------------------------------------- | ------------------- |
| Tier 1: Peer            | Trained Saathi at the relevant locality           | 48 hours            |
| Tier 2: Editorial       | Editorial mediator with `verified_mediator` badge | 7 days              |
| Tier 3: Founding Elders | For Charter-level disputes only                   | 30 days             |

**Process at each tier:**

1. Both parties write a one-page private statement.
2. Mediator listens to each separately first, then facilitates a
   joint conversation if both consent.
3. Outcome: a written record (private to the parties + mediator),
   any platform-status changes (e.g., post locked, endorsement
   revoked), and a published summary if either party requests.
4. Power-Asymmetry Rule applies — higher-trust-weight party does
   not get factual or value veto; on factual questions, evidence +
   validators decide; on value questions, the community process
   decides.

**Storage:** `mediation_cases` (P3 table). PII-encrypted.
Editorial-only read.

## 4. Reformed-actor re-entry pathway

Reformed actors are welcome **only via consented re-entry**.

**Requirements (all must hold):**

- Public statement of harm acknowledged (drafted with editorial,
  reviewed by the affected circle).
- ≥66% of the affected circle consents to re-entry.
- The actor accepts a 12-month conduct-probation period (no
  endorsement weight, no Steward eligibility, no Founding-Elder
  eligibility, no public-figure amplification).
- Re-entry is **never global** — it is scoped to the specific
  circle that consented; other circles can opt them out.
- Annual review by the affected circle; revocable at any time.

**Schema (P2):** `reformed_actor_re_entries (id, user_id,
affected_circle_id, harm_statement_url, consent_vote_summary,
probation_end_at, scope, status, last_reviewed_at, revoked_at)`.

**Hard line:** child-safety offences are **not** eligible for the
re-entry pathway. Period.

## 5. Disability inclusion programme

**WCAG 2.1 AA** is the floor (CLAUDE.md hard rule 9), not the
ceiling. The disability programme operationalises:

- Every public route keyboard-navigable; tested in CI via Playwright
  - axe-core.
- Color contrast 4.5:1 minimum.
- Voice-first as default UX (Ch 04 §1) — same-cost path for
  print-disabled, low-literacy, and elder users.
- Tap targets ≥44 px; sticky-bottom action bar (mobile-first).
- Disability-rights consultant on the editorial advisory roster.
- Saathi-onboarding curriculum includes a 90-minute disability-
  awareness module (Week 4 add-on).
- Disability-led mission circles get an explicit slot at every
  SevaThon (Ch 05).
- Sign-language interpretation budget for Annual Summit and
  flagship webinars (Year 2+).

**Schema (P3):** `accessibility_concerns` table — anyone reports
an accessibility issue; editorial responds within 7 days; status
public.

## 6. Outcome Verifier — separate role

The Outcome Verifier is **not** the same person as the Domain
Expert who validated the original problem or solution. The
separation is the integrity check.

**Role:** an independent verifier who attests, at 6 / 12 / 24 month
follow-ups, that a Mission Circle's claimed outcomes actually
materialised and persisted.

**Anti-vanity-metric rule.** A Mission Circle that paints 200
trees on its outcome page must, 12 months later, have 200 trees
photographed and geo-stamped by an Outcome Verifier — not the
team that planted them. Trees that died in monsoon are a _failure
story_ (Ch 06), not a quietly-removed metric.

**Verifier sourcing.** Editorial-curated from `verified_*`
Authority Badge holders not affiliated with the mission. Paid per
verification (₹500–₹2,000 depending on travel + complexity).
Reverse-conflict-of-interest: a Verifier who has any prior
endorsement on the mission cannot serve.

**Schema (P3):** `outcome_verifications (id, mission_id,
verifier_id, milestone, scheduled_at, completed_at,
attested_metric, attested_value, evidence_urls[],
discrepancy_note, audit_status)`.

**Verification cadence:**

- 6-month — interim outcome claims spot-checked.
- 12-month — final outcome verified (or _partial_ / _failed_).
- 24-month — persistence check (did the well still pump? did the
  cooperative still operate?).

The 24-month persistence layer is what separates SevaPremi from
ordinary impact-reporting platforms — and what makes Solution
Templates worth replicating.

## 7. Saathi mental-health pods

Saathis hold the load. The platform has to hold them back.

**Saathi Care pod = a small group of 5–8 Saathis, monthly check-in,
quarterly retreat, paired buddy.** Funded from Foundation budget;
not optional.

**Components:**

- **Monthly check-in** (60 min, video or in-person) facilitated by
  a trained `verified_mediator`. Confidential; not editorial-read.
- **Quarterly retreat** (1 day, locality-rotating). Travel + meal
  budget covered. Theme: rest + craft + reflection.
- **Paired buddy** — every Saathi has one peer buddy assigned at
  cohort completion. Buddy covers the locality during a
  declared-burnout sabbatical.
- **12-month sabbatical right** — after 12 months sustained, every
  Saathi can take 30 days off without status loss. Peer buddy
  covers.
- **Crisis fallback** — if a Saathi is exposed to traumatic content
  via the distress queue (Ch 02 §6), trained-responder backup
  takes the queue for 72 hours. Therapy-budget access through the
  Foundation's mental-health line.

**Schema (P3):** `saathi_care_pods`, `saathi_care_checkins`,
`saathi_sabbaticals`, `saathi_crisis_fallback_log`. PII-encrypted;
self-read + pod-mediator-read only.

## 8. Beneficiary Voice — the integrity check on every Solution Template

Every Solution Template that affects beneficiaries must have
**either** a beneficiary co-author **or** a beneficiary-validated
draft. No "doing for" without "doing with."

**Operational gate.** A Solution Template cannot enter the
Verifier Queue unless `beneficiary_validators(template_id, user_id,
relationship_to_problem, validation_text, validated_at)` has at
least one row. The validator must declare their relationship
(beneficiary self / family member / direct community).

**Schema (P2):** `beneficiary_validators` (above) + extension on
`solution_templates` with `beneficiary_validation_status` enum
(`pending | validated | failed | bypass_with_editorial_note`).

**Beneficiary-Voice panel** (P4+ for Annual Play Cup, Awards
nominations, contested Solution Templates): a rotating 5-person
panel of self-declared beneficiaries who hear and respond to
templates, missions, and award nominations in monthly sittings.

## 9. No-AI Cadence — quarterly

One day per quarter, the platform runs without AI augmentation.
Locality Pulse pauses; Charter classifier pauses; Distress
classifier _continues_ (safety-critical). Saathis and editorial
operate the queue manually for 24 hours.

**Why:** forces ops-team capacity awareness; surfaces AI-dependence
risks before they become AI-failure crises; trains a fallback muscle
for the day Anthropic has an outage.

**Schema (P4):** `no_ai_cadence_log (run_at, surfaces_paused,
manual_volume_handled, lessons_learned_md)`.

## 10. Generations Audit — quarterly

Every quarter, an internal audit asks: _are we serving today's
adults at the cost of tomorrow's youth?_ Audit scopes: Vastra
slogan slate, Award nominations, Solution Template mix, Saathi
cohort age distribution, Founding Elder roster age distribution,
Youth Cohort participation rate.

**Output:** a one-page Markdown finding published to
`docs/audits/generations-YYYY-Q.md`. If three of the six scopes
miss the youth threshold (defined per scope), the next quarter's
budget rebalances explicitly toward youth.

---

## Decisions for Ajay (Chapter 04)

**D-04-1 · `before-P2`** — Confirm the **free-tier-first launch
rule**: paid Academy tiers go live per-track only after 1,000 free
enrolments in that track. Alternative: launch paid alongside free
to amortise content cost. Default: free-first.

**D-04-2 · `decide-now`** — Confirm the **Reformed-Actor re-entry
threshold at ≥66% community consent**, annually reviewable, scoped
to the consenting circle only — versus alternatives (simple
majority, 75%, no re-entry pathway at all). Default: 66% +
scoped + annual review + child-safety offences ineligible.

---

### 3-line summary

- Academy six dimensions (physical / financial / relational / spiritual-inner / potential / ecological), free voice-first foundation + paid cohort/certification/mentor tiers, Authority-Badge certificates from P2.5, free-tier-first launch rule (1,000 enrolments before paid).
- Five board games + everyone-wins scoring + reformed-actor pathway gated at ≥66% scoped community consent + Beneficiary Voice as a hard gate on every Solution Template; Outcome Verifier role separated from validators with 6/12/24-month attestation as the integrity check on impact claims.
- Saathi Care pods, 12-month sabbatical right, No-AI Cadence quarterly, and Generations Audit quarterly are operational not aspirational — schema and budget allocated, not optional.
