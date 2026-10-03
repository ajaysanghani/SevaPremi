# SevaGroups — Local Circles + Action Circles

## Purpose

Single hub for **all group-shaped containers**:

- **Local Circles** — neighbourhood-based standing groups (meetups, mutual aid)
- **Action Circles** — project-shaped, formed to execute a Mission (≤3 SevaLeaders + subprojects)
- **Community Groups** — geographic umbrella (Area Cluster / District / National)

Consolidated under one URL space (`/groups`) so users see one taxonomy, not three.

## Personas served & primary CTA

- Concerned Citizen → "Find a group near me"
- Volunteer → "Join a circle"
- Connector → "Start a Local Circle"
- Changeleader → "Form an Action Circle for this Mission"
- Saathi / Mentor → Oversee circles in their mandate scope
- Operating team → `/admin/groups` for moderation

## Public surface

- `/groups` — discover (tabs: Local · Action · Community)
- `/groups/[slug]` — group detail + members + activity
- `/groups/create` — unified create flow (picks type via radio)
- `/groups/me` — my memberships

## Admin surface

- `/admin/groups` (roles: `unit_admin_groups`, `super_admin`, `steward`)
- Tabs: All groups · Pending leaders · Member disputes · Inactive (90d)

## Tables (v2 clusters 8 + 9)

- `action_circles`, `action_circle_members`, `subprojects`, `milestones`, `tasks` (cluster 8)
- `local_circles`, `local_circle_members`, `meeting_places` (cluster 9)
- See [db-v2/tables.md](../db-v2/tables.md)

## Contract

- A group has one `type` (`local | action | community`) and one `locality_id`.
- Local Circles have a `meeting_place_id`; Action Circles have a `mission_id` link.
- Action Circle leadership is capped at 3 SevaLeaders by RLS rule.
- 90-day inactive Local Circles auto-flag for steward review (not deleted).
- Members are public (with opt-out for sensitive locality groups).

## Key journeys

- C1 (form circle), C2 (cross-locality replication), C3 (subproject-lead), C4 (co-lead invite) — see [journeys.md](../journeys.md)

## Vertical-slice acceptance

- [ ] `/groups` unified hub with 3 tabs
- [ ] `/groups/[slug]` detail
- [ ] `/groups/create` unified create flow
- [ ] `/admin/groups` moderation
- [ ] Membership join/leave actions
- [ ] Happy-path test (start local circle → invite member → join → meet)
- [ ] RLS: members visible to other members + steward; admin sees all
- [ ] Help articles: `/help/local-circles`, `/help/action-circles`, `/help/start-a-circle`

## Open question

- Whether `/groups` is the canonical URL or `/circles` stays. Default: `/groups` with `/circles` 301-redirecting. Revisit when P3.3 starts.
