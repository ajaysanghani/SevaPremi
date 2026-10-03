# Saathi skill tracks — the talent pipeline

> Canonical reference for how SevaPremi turns a Trainee into a skilled, badged changemaker.
> Last updated: 14 Jun 2026 · Owner: ajay@10xgrowth.com

This document specifies the **competency layer** for the Saathi field network —
the _what_ (skill domains), the _paths_ (tracks), the _where_ (real platform
work), and the _proof_. It reuses two things that already exist:

- **the [Saathi hour ladder](saathi-hierarchy.md#axis-a--seasoning-the-fellowship-ladder)** — Axis-A Seasoning (Trainee 10h → Mentor 500h) — the leveling spine;
- **the eight revenue [units](INDEX.md#units-8-revenue-units)** — where skills are practised on real platform work.

The companion doc [saathi-100h-portfolio.md](saathi-100h-portfolio.md) is the
**proof artifact** a Saathi produces from this system.

> **⚠️ Scope & open dependency (14 Jun 2026).** The **SevaSaathi Fellowship** —
> its **500-hour** programme and **paid-membership** model — is a **separate
> founder spec, still pending**. This document is **only the competency layer**;
> reconcile delivery, eligibility, and pricing against the Fellowship spec when
> it lands. **SwaVikas is _not_ the Saathi container** — it is the platform-wide
> learning surface for _all_ SevaPremi users ([units/swavikas.md](units/swavikas.md))
> and may _supply_ shared courses (e.g. Seva Foundations), nothing more.

> **Design only.** No new schema. The per-track Authority Badges reuse the
> existing badge system in [foundations/identity-roles.md](foundations/identity-roles.md);
> the SevaSaathi unit already issues completion certificates (`saathi_certificates`,
> [units/sevasaathi.md](units/sevasaathi.md)). The founder-ratification items are
> flagged in §7.

---

## 1. A skill is five things, not one

A competency framework that is only a list of skills is generic. SevaPremi's
version binds five layers — the last three are what make it ours, and all three
already exist as infrastructure:

| Layer       | Question                | Lives in                                           |
| ----------- | ----------------------- | -------------------------------------------------- |
| **Domain**  | _What_ skill is this?   | the catalogue taxonomy (§2)                        |
| **Track**   | _Which path_ do I pick? | a **Fellowship track** (§3)                        |
| **Project** | _Where_ do I practise?  | a real **unit mission** (§4)                       |
| **Level**   | _How far_ have I got?   | the **Saathi hour ladder** (§5)                    |
| **Proof**   | _How is it verified?_   | certificate + portfolio + **Authority Badge** (§6) |

The flow a learner experiences: **pick a track → learn it (Fellowship curriculum;
some courses supplied via SwaVikas) → practise it on a live unit → log verified
hours → earn a certificate and a domain badge that raises your Trust Score.** That last clause connects the pipeline to the
platform's **Trust layer** — skills become trust becomes priority, exactly the
three-layer model ([architecture.md](architecture.md)) running on people.

---

## 2. Skill domains (6) + a mandatory common core

Six domains form the catalogue backbone. They are deliberately broad so a
trainee can explore inside one before specialising.

| #   | Domain                                  | Representative skills                                                                                                                                 |
| --- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Research, Knowledge & Insights**      | Research · UX Research · Data Analysis · Documentation · Survey Design · Impact Assessment (M&E) · Knowledge Management                               |
| 2   | **AI, Technology & Innovation**         | Prompt Engineering · AI Applications · Software Testing · No-Code / Low-Code · Automation Design · Product Thinking                                   |
| 3   | **Communication, Media & Storytelling** | Communication · Content Creation · Graphic Design · Video Production · Social Media · Public Speaking · Copywriting                                   |
| 4   | **Community & Volunteer Engagement**    | Community Development · Volunteer Management · Event Coordination · Stakeholder Engagement · Partnership Building · Outreach                          |
| 5   | **Business, Growth & Partnerships**     | Business Development · Networking · Fundraising · CSR Outreach · Sales & Relationship Building · Entrepreneurship                                     |
| 6   | **Operations, Leadership & Execution**  | Project Management · Process Improvement · Leadership · Team Coordination · Strategic Planning · Facilitation · Conflict Resolution · Decision Making |

### Seva Foundations — the common core (not a 7th elective)

**Every Fellow, whatever their track, completes Seva Foundations first.** It maps
exactly to the **10h Trainee tier** ("onboarding cohort"). On a civic platform
that handles PII and works with vulnerable communities, these cannot be optional:

- **Ethics, safeguarding & consent / DPDP** — how we handle a beneficiary's phone, photo, location; the [consent ledger](db-v2/consent-and-dpdp.md);
- **The platform model** — the [three-layer model](architecture.md) (Intent / Trust / Action), the [north-star flow](community/problems-solutions-stories.md), Endorsement vs. Reaction;
- **Vernacular / field communication** — the multilingual field reality.

> A trainee who can shoot a great reel but mishandles a beneficiary's data is a
> liability, not an asset. Foundations is the floor.

---

## 3. Six Fellow tracks (1:1 with the domains)

The learner-facing product is **one track per domain** — no parallel "areas vs.
fellows" structures to confuse students. Each track lives inside the **SevaSaathi
Fellowship** (its delivery + membership model is a separate founder spec — see
the scope note above); SwaVikas may supply individual shared courses.

| Track                                   | Draws on domain | Primary practice units                                              | Capstone                                                                | Authority Badge                |
| --------------------------------------- | --------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------ |
| **Seva Research Fellow**                | 1               | Community spine (Problems → Solution Blueprints), SwaVikas curation | A verified Solution Blueprint + one M&E report                          | `verified_seva_researcher`     |
| **Seva Technology Fellow**              | 2               | `ai_suggestions`-backed missions, SwaVikas tooling, QA              | A shipped tool/automation (drafts via `ai_suggestions`, human-accepted) | `verified_seva_builder`        |
| **Seva Media Fellow**                   | 3               | Stories, SevaShop listings, SevaMilan promo                         | A published Success/Failure Story + a body of real content              | `verified_seva_storyteller`    |
| **Seva Community Fellow**               | 4               | SevaMilan, Groups / Circles, SevaSaathi cohort                      | A hosted event series with logged attendance + a grown circle           | `verified_community_organiser` |
| **Seva Growth Fellow**                  | 5               | SevaShop merchant onboarding, Membership, Collaborations            | An onboarded EcoMerchant / partner + a revenue ledger                   | `verified_seva_partner`        |
| **Seva Operations & Leadership Fellow** | 6               | Kendra ops, Action Circles, Missions                                | A run unit (Kendra cycle or Action Circle) with an outcome              | `verified_seva_operator`       |

Tracks are **starting lanes, not silos** — a Growth Fellow who writes their own
merchant stories is also building Media depth. The track sets the capstone and
the badge; the domains stay shared.

---

## 4. Project-application matrix — every skill on real platform work

The differentiator. Each unit has work that needs doing _and_ teaches a skill
_and_ auto-logs hours. A representative slice (not exhaustive):

| Unit                                                              | Real trainee mission                                                            | Domain                         | Built-in proof                                       |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------ | ---------------------------------------------------- |
| **[SevaShop](units/sevashop.md) / [Kendra](units/sevakendra.md)** | Write product listings + EcoMerchant origin stories (real catalogue copy)       | 3 Media                        | Published listing                                    |
|                                                                   | Onboard a local SHG / Khadi / organic merchant; pitch listing tiers             | 5 Growth                       | Signed `merchant_agreement`                          |
|                                                                   | Reconcile a Kendra **COD settlement ledger**                                    | 6 Ops / financial literacy     | Real cash handled                                    |
|                                                                   | Slow-moving-SKU + consignment-turnover report                                   | 1 Research                     | Dashboard delivered                                  |
|                                                                   | Run the goods-receipt → fulfilment cycle                                        | 6 Ops                          | Orders fulfilled                                     |
| **[SevaMilan](units/sevamilan.md)**                               | Plan + host a real meetup                                                       | 4 Community                    | **Attendance cert → seasoning hours, automatically** |
|                                                                   | MC / facilitate a circle session                                                | 3 / 6                          | Host verification                                    |
|                                                                   | Promo reel + post-event Story                                                   | 3 Media                        | Published Story                                      |
| **[SwaVikas](units/swavikas.md)**                                 | Author a course module (course-authoring journey)                               | 3 Media / instructional design | Published `swavikas_module`                          |
|                                                                   | Curate an external track (NPTEL / SWAYAM / Khan)                                | 1 Knowledge                    | Live track                                           |
|                                                                   | Build an AI quiz / study-buddy that drafts into `ai_suggestions`                | 2 Technology                   | Human-accepted suggestion (hard-rule-3 clean)        |
| **[SevaSaathi](units/sevasaathi.md)**                             | Maintain your own **public evidence file**                                      | 1 Documentation                | Endorsed at scope                                    |
|                                                                   | Lead a subproject / Action Circle                                               | 6 Leadership                   | Circle outcome                                       |
| **[SevaMentor](units/sevamentor.md)**                             | Senior Fellow mentors a junior; session log credits both ladders                | 6 Leadership (Coordinator fn)  | Logged session                                       |
| **[SevaYatra](units/sevayatra.md)**                               | Run service-trip logistics + document the journey                               | 4 / 3                          | Trip report + Story                                  |
| **Community spine**                                               | Research a Problem → draft a Solution Blueprint (AI-screened + expert-verified) | 1 Research                     | Verified template                                    |
| ([Problems → Stories](community/problems-solutions-stories.md))   | Measure a mission's outcome                                                     | 1 M&E                          | Outcome feeds the Trust layer                        |
|                                                                   | Write the Success / Failure Story (north-star endpoint)                         | 3 Storytelling                 | Published Story                                      |

Two structural wins:

- **SevaMilan and SevaSaathi already auto-log hours** (attendance certs, completions) — for those units the _Level_ layer is free, no new tracking.
- **Authoring compounds** — a senior Media Fellow's capstone can be the very course (published on SwaVikas, open to all) that the next cohort learns from. The pipeline feeds its own curriculum — a talent flywheel.

---

## 5. Leveling on the Saathi hour ladder

The [Axis-A Seasoning ladder](saathi-hierarchy.md#axis-a--seasoning-the-fellowship-ladder)
**is** the progression. Each tier maps to what a Fellow _produces_ — worked
example, the **Media Fellow**:

| Tier           | Verified hours | What they produce                                                                                |
| -------------- | -------------- | ------------------------------------------------------------------------------------------------ |
| Saathi Trainee | 10h            | Seva Foundations + 3 product blurbs **or** 1 event recap                                         |
| Saathi         | 30h            | A full EcoMerchant story page + 1 promo reel                                                     |
| Senior Saathi  | 100h           | Owns a unit's content presence for a quarter (→ [portfolio milestone](saathi-100h-portfolio.md)) |
| Lead Saathi    | 250h           | A published Success Story + mentors 2 juniors                                                    |
| Mentor Saathi  | 500h           | Co-authors the Fellowship Media track + co-trains the cohort                                     |

> **Keep skill depth distinct from geographic mandate.** A 500h Media _Mentor
> Saathi_ is a skill-depth milestone (Axis A) — it is **not** a _Seva Mentor_
> (the Axis-B tier-2 geographic seat). Same word, resolved in
> [saathi-hierarchy.md](saathi-hierarchy.md#axis-b--mandate-scope); do not
> recreate the name clash in track copy.

---

## 6. Proof & the Trust tie-in

Three stacked proofs, strongest last:

1. **Certificate** — a completion certificate (PDF via `packages/pdf`); the SevaSaathi unit already issues these via `saathi_certificates`.
2. **Portfolio** — the real published work itself: listings, Stories, dashboards, an onboarded merchant. Captured in the [100-hour portfolio](saathi-100h-portfolio.md).
3. **Authority Badge** — a per-domain badge (table in §3) that plugs into the **Trust layer** and the **Endorsement engine**. The badge is granted on evidence + endorsement at scope, never by self-assessment.

A Saathi's profile then reads:
_"Lead Saathi · Seva Media Fellow · Verified Seva Storyteller — 11 published
Stories, 4 EcoMerchant pages."_ — simultaneously a training record, a trust
signal, and proof the platform got real work done.

---

## 7. Decisions for founder ratification

| #   | Recommendation                                                                                                                                                                                                                        | Status   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | **Seva Foundations** = the mandatory 10h Trainee core (ethics / safeguarding / DPDP + platform model)                                                                                                                                 | proposed |
| 2   | Delivery + leveling + pricing live in the **SevaSaathi Fellowship** (500h + paid membership) — a separate founder spec, **pending**. SwaVikas is platform-wide and only _supplies_ shared courses; tracks are **not** SwaVikas tracks | proposed |
| 3   | Levels gate on **verified hours + a portfolio artifact**, never self-assessment                                                                                                                                                       | proposed |
| 4   | One **Authority Badge per track**, feeding the Trust layer                                                                                                                                                                            | proposed |
| 5   | Promote **Impact Measurement (M&E)** and **Facilitation / Conflict Resolution** into the top-10 core competencies                                                                                                                     | proposed |

---

## Related

- [saathi-hierarchy.md](saathi-hierarchy.md) — the 3-axis role model; the hour ladder this leveling rides on.
- [saathi-100h-portfolio.md](saathi-100h-portfolio.md) — the proof artifact + the 1·1·1 immersion model.
- [units/sevasaathi.md](units/sevasaathi.md) — the SevaSaathi programme that owns delivery (500h + paid membership; founder spec pending).
- [units/swavikas.md](units/swavikas.md) — platform-wide learning surface for _all_ users; may supply shared courses, not the Saathi container.
- [foundations/identity-roles.md](foundations/identity-roles.md) — badges + roles the Authority Badges reuse.
- [architecture.md](architecture.md) — three-layer model (Intent / Trust / Action) the pipeline feeds.
