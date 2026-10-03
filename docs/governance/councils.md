# Councils — State / India / NRI / Global Advisory

## Purpose

Governance bodies — they **ratify policy, approve major decisions, elect each other**, and convene quarterly. They **do not run programs**. Operations stay with unit teams + Super-Admin.

## The 4 councils

| Council             | Members                                                                   | Scope             | Term      |
| ------------------- | ------------------------------------------------------------------------- | ----------------- | --------- |
| **State Council**   | Elected from Stewards in the state                                        | One state         | 24 months |
| **India Council**   | Elected from State Councils                                               | National          | 24 months |
| **NRI Council**     | Elected by NRI members                                                    | Global diaspora   | 24 months |
| **Global Advisory** | Invited senior advisors (former Council members, mentors, allied leaders) | Global (advisory) | 24 months |

All four use **the same template** — only the scope, electorate, and approval ceiling differ.

## What councils do

- **Ratify** policy changes (charter amendments, behavioural standards, tier rules)
- **Approve** major decisions above defined thresholds (e.g., budget reallocations > ₹5L, new revenue units, MoUs with > 3-year duration)
- **Elect** the next-tier council members
- **Resolve** disputes escalated by Stewards
- **Convene** quarterly (in-person or virtual) and publish meeting notes + decisions

## What councils do NOT do

- Run programs (Membership / Milan / Saathi / etc.) — that's the unit teams
- Day-to-day moderation — that's Stewards
- Direct fundraising — that's the operating teams (NRI Council can ask, but doesn't custody)
- Override Super-Admin on operational matters

## Personas served & primary CTA

- Member / Saathi → "View council members" / "See latest decisions"
- Council member → `/admin/councils/<scope>` login, vote on pending decisions, post meeting minutes
- Operating team → No direct interaction; reads ratified policies and applies them

## Public surface

- `/councils` — overview of the 4 councils
- `/councils/[scope]` — council detail (members, current term, recent decisions, upcoming meeting)
- `/councils/[scope]/decisions` — public log of ratified decisions
- `/councils/[scope]/elections` — current/upcoming elections (Phase 4+)

## Admin / Council surface

- `/admin/councils/<scope>` (roles: `council_<scope>_member`, `super_admin`)
- Tabs: Roster · Meetings · Decisions · Approval queue · Elections (Phase 4+)

## Tables (v2 cluster 13)

- `governance_bodies` (one row per council)
- `council_members` (FK to `profiles` + `council_id` + `seat_started_at` + `seat_ended_at` + `role` (chair / member / secretary))
- `council_meetings` (date, agenda_md, minutes_md, attendees[])
- `council_decisions` (decision_md, status (pending/ratified/rejected), council_id, related_entity?, decided_at)
- See [db-v2/tables.md](../db-v2/tables.md)

## Approval thresholds (operator-tunable)

Stored in `system_config`:

| Decision type              | Approved by             | Default threshold            |
| -------------------------- | ----------------------- | ---------------------------- |
| Charter amendment          | India Council           | 2/3 vote                     |
| New revenue unit           | India Council           | Simple majority              |
| Budget reallocation > ₹5L  | India Council           | Simple majority              |
| State-level program        | State Council           | Simple majority              |
| Steward dispute escalation | State Council           | Simple majority              |
| Tier rule change           | India + Global Advisory | India 2/3 + Advisory consult |

## P3.5 slice scope

The 4 councils share one schema + one admin template. Slice = build the template once + instantiate 4 times.

- [ ] `governance_bodies` + `council_members` + `council_meetings` + `council_decisions` create-now
- [ ] `/councils` overview + `/councils/[scope]` detail
- [ ] `/admin/councils/<scope>` member view with approval queue
- [ ] Decision log → `audit_log`
- [ ] Meeting minutes published (markdown in `documents` bucket)
- [ ] Happy-path test (chair posts decision → members vote → decision ratified → published)
- [ ] RLS: members see own council's pending decisions; public reads ratified decisions only
- [ ] Help articles: `/help/state-council`, `/help/india-council`, `/help/nri-council`, `/help/global-advisory`

## Open questions

- Election mechanism (Phase 4+): in-app voting vs external (e.g., Helios). Default: in-app simple ranked-choice once we have > 50 Stewards per state.
