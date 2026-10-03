# Crisis

## Purpose

Crisis coordination surface — floods, fires, accidents, hyperlocal emergencies. Distinct from regular problems by being **time-critical, geo-tight, and editorially gated**. Surfaces helplines, resource locations, real-time updates.

## Status

**Tables shipped (cluster 15).** Crisis route exists as read-only. Polish + admin gating in P3.3. Publish-gate ML check is deferred per [ADR 003](../adr/003-crisis-publish-tone-gate-deferred.md).

## Personas served & primary CTA

- Concerned Citizen → "Find crisis info near me" / "I need help" / "I can help"
- Local Saathi / Mentor → "Coordinate response"
- Operating team → `/admin/crisis` to publish events + curate helplines
- Editorial → Tone-gate review on publish (manual until Charter Classifier ships)

## Public surface

- `/crisis` — active crises (locality-faceted)
- `/crisis/[slug]` — crisis detail (status, resources, helplines, real-time updates)
- `/crisis/sos` — generic SOS / report-a-crisis (in footer per P2.13)

## Admin surface

- `/admin/crisis` (roles: `unit_admin_crisis`, `super_admin`, `steward`, `editorial`)
- Tabs: Active · Resolved · Helplines · Pending publish · Audit

## Tables (v2 cluster 15)

- `crisis_events`, `crisis_helplines`, `crisis_updates`
- See [db-v2/tables.md](../db-v2/tables.md). 1 create-now, others [fwd].

## Publish gate

Per [ADR 003](../adr/003-crisis-publish-tone-gate-deferred.md):

- Today: editorial-only RLS on INSERT + UPDATE; editorial review-by-convention before publish.
- Future (when Charter Classifier ships): automated tone-gate that calls `routeRequest()` and blocks sensational / inflammatory framing.

## Performance

Lighthouse CI runs on `/crisis/[slug]` per P2.0 finish-out PR 6 — keeping LCP < 2.5s on India 4G is non-negotiable for crisis pages.

## Key journeys

- New journey CR1 (find crisis), CR2 (report SOS), CR3 (coordinate response) — add in P3.3

## P3.3 polish slice scope

- [ ] Helplines admin CRUD (with `crisis_helplines` table create — currently [fwd])
- [ ] Publish gate UI (editorial-only)
- [ ] Real-time update feed (poll 30s; per pending-decisions)
- [ ] SOS form in footer
- [ ] Help articles: `/help/crisis`, `/help/sos`
