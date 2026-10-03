# SevaMissions

> Model locked by [ADR 006](../adr/006-missions-first-class-entity.md) (05 Jun 2026). Build plan: [.claude/plans/p3.3-mission-projects-directory.md](../../.claude/plans/p3.3-mission-projects-directory.md).

## Purpose

Strategic, multi-circle initiatives — the connective tissue between many Problems / Solutions and the Action Circles that execute them. A Mission has a goal, a scope (District → National), a curated set of **Solution Blueprints**, multiple Action Circles working on subprojects, outcome metrics, and its own **followers + comments**. Missions can be **replicated** across localities.

## Model (ADR 006)

A **Mission is a dedicated table** (`missions`, cluster 8), modelled on `action_circles` conventions — **not** a `content` row with `type='mission'`. Per ADR 006, `mission` is a **first-class polymorphic entity, peer to `action_circle`**: it can be directly followed, commented on, reacted to, tagged, endorsed, metered, stage-logged, and embedded (the 9 CHECK-gated accessory tables were widened to accept `mission`; `reactions`/`flags`/`moderation_actions` are free-text). The detail page may also **aggregate** these from child circles for roll-up views.

## Personas served & primary CTA

- Concerned Citizen → "See active missions near me"
- Volunteer → "Join a mission's Action Circle"
- Changeleader → "Form an Action Circle for this Mission" / "Start a new Mission"
- Donor → "Fund this Mission"
- Saathi / Mentor → Oversee missions in their mandate scope
- Operating team → `/admin/missions` for vetting + status moves

## Public surface

- `/missions` — discover (locality / category / scope / status / sector filters)
- `/missions/[slug]` — Mission detail (solution-template set, circles, subprojects, metrics, stories, **followers + comments**)
- `/missions/create` — start a Mission (gated to vetted changeleaders)
- `/missions/[slug]/replicate` — replicate this Mission in my locality

Top-bar nav: **Missions** tab sits immediately after **Action Circles** (`apps/web/lib/nav/registry.ts`).

## Admin surface

- `/admin/missions` (roles: `unit_admin_missions`, `super_admin`, `steward`, `editorial`)
- Tabs: Active · Pending · Stalled (90d) · Closed · Replications

## Tables (v2 cluster 8)

- **`missions`** (NEW; dedicated table — slug, name, description_md, goal_md, owner_profile_id, locality_id, category_id, scope_layer `district|state|macro_region|national`, initiator_kind [sector], cover triple, status `draft|active|stalled|completed|archived`, current_stage, visibility, primary_solution_blueprint_id, replicated_from_mission_id, counters incl. follower_count/comment_count).
- **`mission_solution_blueprints`** (NEW; M:N → `content` solution-templates — role `anchor|recommended|adopted`, position).
- Execution + outcomes **reuse the shared C8/C5 tables** against `action_circles` (a Mission aggregates its circles): `action_circles` (via `mission_id`), `subprojects`, `milestones`, `tasks`, `circle_obstacles`, `impact_metrics`, `stage_transitions`, `story_details`, `entity_stakeholders`, `endorsements`, `entity_tags`, `comments`, `user_follows`, `reactions`.

> The old draft listed `mission_circles_link`, `mission_metrics`, `mission_outcomes` — **eliminated**. v2 generalized them away (direct `action_circles.mission_id` + polymorphic `impact_metrics` + `story_details`). The P-P-N-C governance overlay (`mission_governance`, `ppnc_participation`, …) attaches to `missions` and ships later (cluster 18-gov [fwd]).

## Solution blueprints

A Mission **curates a set** of Solution Blueprints (anchor + recommended) via `mission_solution_blueprints`. An **Action Circle anchors at most one** via the nullable `action_circles.anchor_solution_id` — `NULL` = independent / custom action plan, set = cloned-and-executing. Both are first-class: a circle may stand alone or run a template.

## North-star alignment

A Mission sits at the apex of the north-star flow:

Problem → Ideas → Solution Blueprint → **Mission** → Action Circles → Stakeholders → Progress → Impact → Stories

Per CLAUDE.md, this is the primary aggregation point for trust signals (endorsements weighted, expert validation, stakeholder commitments).

## Subproject kinds

10 kinds (pre-widened May 22): `research`, `funding`, `events`, `promotion`, `outreach`, `advocacy`, `monitoring`, `procurement`, `legal_action`, `other`.

## Key journeys

- C1 (form mission-circle), C2 (replicate), C4 (co-lead invite), F1 (funder-filter), F2 (CSR-criteria) — see [journeys.md](../journeys.md)

## Vertical-slice acceptance

- [ ] `/missions` listing with rich filters (locality / category / scope / status / sector)
- [ ] `/missions/[slug]` detail with solution-template set + circles + metrics + stories + followers + comments
- [ ] `/missions/create` (gated)
- [ ] `/missions/[slug]/replicate` flow
- [ ] `/admin/missions` admin
- [ ] Stage transitions logged to `audit_log`
- [ ] 90-day stalled prompt → ai_suggestions for retrospective
- [ ] Happy-path test (citizen → mission idea → vetted → circles form → milestone hit → outcome captured)
- [ ] RLS: circle members and stakeholders can update; editorial/steward override
- [ ] Help articles: `/help/mission`, `/help/action-circle`, `/help/subproject`, `/help/replicate-mission`, `/help/follow-mission`
