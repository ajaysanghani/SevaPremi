# Problems → Solutions → Stories (the north-star flow)

## Purpose

The original problem-resolution flow — the heart of SevaPremi. Citizens report problems; ideas accumulate; templates emerge; Missions form; outcomes are quantified; success and failure stories are captured.

## Status

**Shipped (P1 + P2.x).** This doc covers polish + stage-transition completion in P3.3, plus the consolidated 90-day stalled retrospective prompt.

## Personas served & primary CTA

- Concerned Citizen → "Report" / "Add detail" / "Verify" / "Share"
- Volunteer → "Join existing mission"
- Domain Expert → "Validate"
- Connector → "Mobilise residents"
- Donor → "Pledge funding"
- Influencer (`public_figure` badge) → "Amplify"
- Stakeholder Rep → "Respond on behalf of org"
- Inspiration Curator → "Adopt an Inspiration as a Solution"
- Researcher / Journalist → Browse retrospectives
- Operating team → `/admin/problems` and Editorial Inbox

## Public surface

- `/problems` — discover (locality + category + stage filters)
- `/problems/[slug]` — problem detail + ideas + linked solution blueprints + assigned mission
- `/problems/report` — voice + form entry (Bhashini in Phase 4)
- `/solutions` — solution blueprint catalog
- `/solutions/[slug]` — template detail + replication history
- `/stories` — listing (success / failure / interim)
- `/stories/[slug]` — story detail with embedded impact metrics

## Admin surface

- `/admin/inbox` — Editorial Inbox (already shipped, P2.0)
- `/admin/verification-queue` — Expert validations
- `/admin/problems` — stage moves, retrospective audit

## Tables (v2 cluster 4)

- `posts` (polymorphic content core), `problems`, `ideas`, `solution_blueprints`, `inspirations`, `stories`
- `problem_stage_transitions`, `problem_obstacles`, `problem_retrospectives`
- See [db-v2/tables.md](../db-v2/tables.md) and the pre-v2 [data-model.md] (folded into db-v2/tables.md by P3.0).

## Stage flow

`reported → triaged → ideas_open → template_drafted → template_published → circle_formed → in_progress → impact_measured → story_published | abandoned`

Each transition appends to `problem_stage_transitions` (append-only log).

## Expert review flow

AI screens new templates → editorial verifies → expert validates → publish. Detailed in the (now-folded) `expert-review-posts-architecture.md` content.

## Reactions vs endorsements

- **Reactions** (like / verify / save / share) — lightweight, public count on `posts`.
- **Endorsements** (validate / verify_local / amplify / fund_committed) — heavy, weighted by authority badge, evidence-bearing, audited.

## 90-day stalled retrospective

Auto-prompt at 90 days in a non-terminal stage → editorial reviews → retrospective row written (success / failure / abandoned) → corpus for AI pattern surfacing.

## Key journeys

- A1–A4, B1, B2, B5–B10, C2, C5, E2, E3, G1, G2 — see [journeys.md](../journeys.md). Almost every journey touches this flow.

## P3.3 polish slice scope

- [ ] Stage-transition UI affordances (only viewers with permission see the move buttons)
- [ ] Retrospective prompt UI (when stalled 90d) → `ai_suggestions`
- [ ] Replication flow polish (template → new mission in new locality)
- [ ] Story interim-vs-final visual distinction
- [ ] Help articles refresh (all north-star terms)
