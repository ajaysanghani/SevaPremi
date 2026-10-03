# Super-Admin

## Purpose

The cross-unit operations cockpit. Founder-only at launch; expands to a small core team. Manages role grants, system config, badge approvals, audit log browsing, DPDP / consent admin, feature-flag operations.

## Personas served & primary CTA

- Super-Admin → `/admin` (cross-unit dashboard)
- Steward → Read-only on most super-admin surfaces; cannot mutate roles

## Public surface

None. All routes are `/admin/*` and gated.

## Admin surface (own routes, top-level)

- `/admin` — operator dashboard (cross-unit KPIs, recent activity, queue depths)
- `/admin/system-config` — operator-tunable values (persona catalog, level ladder, thresholds, invite points)
- `/admin/roles` — grant / revoke `super_admin`, `steward`, `unit_admin_<slug>`, `saathi_admin`, `editorial`
- `/admin/badges` — review + grant authority credentials
- `/admin/audit-log` — searchable audit log browser (entity_type + entity_id + actor)
- `/admin/feature-flags` — PostHog feature-flag CRUD (proxy UI)
- `/admin/consent` — DPDP consent ledger + data-subject-rights workflow
- `/admin/ai-suggestions` — Editorial Inbox cross-unit view

## Tables (v2 clusters 1 + 21 + 22)

- `moderator_roles`, `authority_credentials`, `consent_receipts` (cluster 1)
- `audit_log`, `ai_suggestions`, `ai_interactions` (cluster 21)
- `system_config`, `system_thresholds`, `cta_overrides`, `rate_limits` (cluster 22)
- See [db-v2/tables.md](../db-v2/tables.md)

## Role grant contract

A role grant is a row in `moderator_roles`:

- `(user_id, role, scope?, granted_by, granted_at, revoked_at?)`
- Scoped roles (`unit_admin_<slug>`) constrain RLS access to that unit's tables.
- `super_admin` is the only role that can grant other roles.
- All grants/revokes audit to `audit_log`.

## System config

The single source of truth for operator-tunable values that should NOT require a deploy. Per [system-config.md] (folded into [foundations/identity-roles.md](../foundations/identity-roles.md)):

- Persona catalog
- Saathi level ladder (10/30/100/250/500 hours)
- Affiliate invite points (default 10)
- Council term length (default 24 months)
- Council approval thresholds
- Crisis publish gates
- Rate limits (comment / report / endorse)

## DPDP / consent admin

Per [db-v2/consent-and-dpdp.md](../db-v2/consent-and-dpdp.md):

- 3-tier consent model (essential / functional / marketing)
- `consent_receipts` ledger (immutable, append-only)
- Data-subject-rights workflow (access, rectify, erase, port)
- Minor-account handling

## P3.5 slice scope

- [ ] `/admin` dashboard with cross-unit KPI cards
- [ ] `/admin/system-config` editing UI for the listed values
- [ ] `/admin/roles` grant/revoke
- [ ] `/admin/badges` review queue
- [ ] `/admin/audit-log` browser
- [ ] `/admin/consent` DPDP workflow
- [ ] Happy-path test (grant role → user gains scoped access → revoke → loses access)
- [ ] RLS: only `super_admin` can mutate; `steward` reads most surfaces
- [ ] Help articles: internal docs only (no public `/help` for super-admin)
