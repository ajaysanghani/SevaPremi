# Blueprint Chapter 05 — Mobilization

> SevaThons, Webinars, Awards, Crisis Mode, Annual Summit.
> 2026-04-27 · v2.1 · cap 2,000 words · actual ~1,510

---

## 1. SevaThon — final name, two formats

**Final name: SevaThon.** Rejected alternatives: _SevaSprint_ (too
startup-flavoured), _SevaLab_ (lab-coat connotation off-tone),
_SevaCamp_ (military / scout connotation), _Mission Marathon_
(awkward bilingual). SevaThon is recognisable, bilingual-friendly
(Hindi + English), and Charter-aligned.

**Two formats**:

| Format         | Duration  | Cadence                   | Scale per event                  | Goal                                                                                                  |
| -------------- | --------- | ------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Mini SevaThon  | 20 hours  | Monthly per emergent site | 5–25 participants                | Tackle a defined locality problem; produce a Solution Template draft + Mission Circle launch          |
| Major SevaThon | 100 hours | Twice yearly (national)   | 50–500 participants across sites | Tackle a cross-locality theme; produce 5–10 Solution Templates; launch ≥3 cross-locality replications |

**Mini SevaThon flow**:

1. Locality Steward declares a SevaThon at least 14 days ahead;
   problem topic + 2–3 stakeholder slots open.
2. Saathis recruit cohort participants (mix of personas).
3. Hour 0–4: structured problem definition + stakeholder dialogue.
4. Hour 4–16: small-group work on Solution Template drafts;
   AI Vastra-slogan-curator and digest-composer assist (queued
   suggestions, not silent writes).
5. Hour 16–20: Beneficiary Voice review, draft submission to
   Verifier queue, Mission Circle commitments documented.

**Major SevaThon flow**: above expanded, with Founding-Elder
keynote, Wisdom-Compass tension framing for the theme, and a
closing Three-Mirrors review. Hosted at a Kendra (or rotating
across sites), with diaspora chapters joining via video.

**Compliance:** all SevaThon participation is opt-in (Charter line);
participants under 18 require parental consent + POCSO-safe
configuration; verified mandatory-reporter on duty for the full
event (Ch 04 §3 escalation paths active).

**SevaThon matcher** (Ch 02 AI surface): proposes participant
matches across personas + skills + locality; lands in
`ai_suggestions.kind = 'sevathon_match_proposal'`; Saathi accepts.

**Schema (P2):** `sevathons (id, format, host_locality_id, theme,
declared_at, starts_at, ends_at, problem_link_id, stakeholder_slots,
status)`, `sevathon_participants`, `sevathon_outputs (template_id |
mission_id | retrospective_md)`.

## 2. Recurring multilingual webinars

**Cadence:** weekly, rotating language slot. Year-1 launch
languages: Hindi, English, Tamil, Marathi, Gujarati, Bengali,
Assamese, Kannada, Telugu, Malayalam (10).

**Topic source:** AI webinar-topic miner (Ch 02) drafts proposals
from `ai_suggestions`. Editorial picks. **Never** an
auto-published topic.

**Format:** 60-minute live + 20-minute Q&A. Recorded for offline

- low-bandwidth replay. Bhashini live-translates Q&A. Captioned.
  Sign-language interpretation budget for one webinar per month
  (Year 2+).

**Charter classifier** runs on every webinar title, abstract, and
slide deck before publish. Sectarian / political / vulgar / blame-
amplifying drafts get auto-blocked into editorial review.

**Schema (P2):** `webinars (id, slug, title_locale_default,
title_translations_jsonb, host_user_id, scheduled_at, locale,
recording_url, viewers_count, captions_url, status)`.

## 3. Awards for Unsung Change Leaders

**Status: deferred to P2.5.** Awards launch only after **the first
full Problem → Mission → Outcome cycle has completed** in an
emergent blooming site (i.e., at least one Mission Circle has
finished, with a 12-month outcome verification by an Outcome
Verifier). The reasoning: Awards without proven cycles produce
performative recognition; Awards after a real cycle produce
honour.

**When P2.5 fires:**

- **Categories (8):** Locality Saathi of the Year, Solution
  Steward of the Year, Beneficiary Voice (one award given by
  beneficiaries to a Saathi or Steward, _not_ the other way
  round), Youth Champion (under 25), Disability-Led Mission of
  the Year, Cross-Locality Replication of the Year, Verified
  Outcome (a Mission whose 24-month persistence check passed),
  Quiet Mediator (a `verified_mediator` who resolved at least
  three Tier-2 cases without escalation).
- **Nomination flow:** any platform user nominates; AI awards-
  nominator drafts a one-paragraph case from `audit_log` +
  outcome verifications; nominator accepts/edits; submitted to
  peer-review.
- **Peer review:** a 5-person rotating panel per category, mixing
  Founding Elders (1) + Local Leaders Forum (2) + Beneficiary
  Voice (1) + youth (1). 30-day review window. **No
  leaderboards** (Charter line, anti-list).
- **Micro-grants:** ₹25k–₹2L per category winner (Year 1
  Awards-cycle budget ~₹15L total, funded by Patrons + Foundation
  reserves). Grants tied to a _next-mission proposal_, not just
  recognition cash.
- **Anti-gaming guardrails (Ch 10 risk register):** multi-tier
  review, audit-trail required for nomination, manufactured-
  endorsement graph anomaly detection, public-ledger of
  every Award decision (who voted what, when).

**Schema (P4):** `awards (id, category, year, winner_user_id,
peer_review_summary_url, micro_grant_inr, public_ledger_url,
nominated_count, decided_at)`, `awards_nominations`,
`awards_peer_reviews`, `awards_anomaly_findings`.

## 4. Crisis Mode

When something terrible happens — flood, communal incident, child-
safety emergency, a public-health outbreak — SevaPremi needs to
move from _Slow News_ to _Crisis Mode_ without breaking either
discipline.

**Declared `crisis_event`** (P2 table):
`crisis_events (id, kind, declared_by_user_id, declared_at,
verified_at, locality_id, severity, mobilization_sla_target,
status, off_ramp_at, abuse_review_status)`.

**Who can declare:** any Locality Steward, any editorial member
with `crisis_declarer` role, or any 3 Saathis from the same
locality acting concurrently. **No founder-declared crisis** — keeps
the trigger ground-led.

**Mobilization SLA targets** (when Crisis Mode is active for a
declared event):

- Editorial response within 4 hours
- Distress-classifier auto-priority on every UGC post tagged with
  the event
- Donor / CSR fast-lane: pre-vetted partners receive an alert with
  the Mission Circle that's mobilising; pledge flow (Ch 07
  non-custody) takes priority routing
- Government-stakeholder slot opened (Ch 08, P-P-N-C); cap rules
  still apply
- All Charter rules still apply — _no anger amplification, no
  blame copy, no perpetrator naming_. Crisis copy goes through
  the **Critical Slow-News exception** path with a named editor on
  shift.

**Verified-need triage:** every claimed need (e.g., "1,000 food
packets at Patdi") has to come from a Saathi-attested or
beneficiary-attested source, with a geo-stamp and a contact path.
Unverified needs go to a private queue, not the public Crisis
page.

**Off-ramp:** Crisis Mode auto-expires 14 days after declaration
unless an editorial member explicitly extends. On expiry: the
event page becomes a _retrospective_; Mission Circles continue
under normal cadence; a Founding-Elder review checks whether
Crisis Mode was warranted (abuse-prevention).

**Abuse-prevention rule:** if Founding-Elder review finds a
Crisis Mode declaration was not warranted, the declaring Saathi /
Steward is paused for 30 days; repeat offence within a year =
Saathi-status revocation. Crisis Mode is for crises, not for
mobilising attention.

**Crisis page** (`/[locale]/crisis/[event-slug]`): tonal palette
is _calm urgency_. Helpline numbers at top (iCall, AASRA,
Childline, NCW). Verified-need list. Saathi-attested updates.
Editorial on-shift named. SLA clock visible. No anger copy.

## 5. Annual SevaPremi Summit — Year 2 flagship, not Year 1

**Status: Year 2 only.** Year 1 attempts at a national summit
without a real Mission corpus produce ceremony without substance.
Year 2 is when the first 24-month outcome verifications and
cross-locality replications form a story worth gathering for.

**Year 2 spec (preview):**

- 3 days, locality-rotating (first edition in an emergent
  blooming site, not a metro)
- 200–500 attendees (mix of Saathis, Stewards, Patrons, Founding
  Elders, Local Leaders Forum representatives, Beneficiary Voice
  panel, diaspora chapter delegates, advisors, journalists)
- 8 plenary tracks (one per dimension of wholeness + Wisdom
  Compass tension panel + Awards ceremony)
- A **No-AI Day** is built in for Day 2 (Ch 04 §9)
- Charter recital open + close
- Sign-language interpretation; Bhashini live-captioning; physical
  accessibility audit before venue confirmation

**Funding:** ticketed (₹2,500–₹15,000 sliding scale; Saathi /
youth / disability / Beneficiary Voice attendance free or
subsidised); Patron and CSR sponsorship at Mission Circle level
(Ch 08); no government revenue at org level (Charter).

**Schema (P5):** `summits`, `summit_attendees`, `summit_tracks`.

## 6. Festival + Indian-calendar marketing

(Detail in Ch 06 voice/media chapter — included here as a pointer
because mobilisation cadences anchor on it.) SevaThons cluster
around: Sankranti / Pongal (Jan), Holi (Mar), Akshaya Tritiya
(Apr-May), Eid-ul-Fitr (variable), Independence Day (Aug),
Onam (Aug-Sep), Navratri / Durga Puja / Dussehra (Sep-Oct),
Bhai Dooj (Nov), Christmas + Year-end giving (Dec). Region-
specific festivals layered per archetype (Bihu / Mizoram festival
/ Northeast for those localities). Charter neutrality preserved
— SevaThons reference festivals as _cultural_ anchors, never as
_religious_ alignments.

## 7. Mobilisation revenue posture

Revenue from mobilisation flows is for SevaPremi's own membership /
Patrons / Locality Digest paid tiers (Ch 07), **never** for
Mission-Circle donations (non-custody — Charter). SevaThon
sponsorship is allowed _at the Mission Circle level only_, under
Ch 08 P-P-N-C governance + caps.

---

## Decisions for Ajay (Chapter 05)

_(None for this chapter — defaults stand.)_

The two confirmable defaults are: (a) SevaThon is the final name;
(b) Awards deferred to P2.5 after first full Problem → Mission →
Outcome cycle in an emergent site. Both are operational
constraints derivable from Charter (apolitical / non-zero-sum)
and from earlier-chapter decisions (Bloom-Anywhere depth + Outcome
Verifier role) — a dedicated decision request would be ceremonial.

---

### 3-line summary

- SevaThon (final name) ships in two formats — Mini (20 hours, monthly per site) and Major (100 hours, twice yearly national) — and recurring multilingual webinars run weekly across 10 launch languages, all Charter-classifier-gated and Bhashini-translated.
- Awards for Unsung Change Leaders deferred to P2.5 (after first full Problem → Mission → Outcome cycle), 8 categories, ≤₹2L micro-grants tied to next-mission proposals, no leaderboards, multi-tier peer review with anti-gaming guardrails.
- Crisis Mode: 3-source ground-led declaration (no founder fiat), 4-hour editorial SLA, verified-need triage only, 14-day auto-expiry, Founding-Elder abuse-prevention review; Annual Summit deferred to Year 2 because ceremony without a Mission corpus is hollow.
