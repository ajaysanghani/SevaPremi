# Seva Organizations

## Purpose

Organizational stakeholders — NGOs, gov departments, panchayats, RWAs, schools, hospitals, faith bodies, cooperatives, media outlets. Each has a public profile, a `claim` flow (an authorized rep claims the editorial-seeded profile), branches (multi-location), and stakeholder relationships to problems / missions.

## Personas served & primary CTA

- Concerned Citizen → "View organization"
- Stakeholder Representative → "Claim this profile" / "Update our profile"
- Donor / Funder → "Filter missions by partnered org"
- Connector → "Invite an org as stakeholder"
- Operating team → `/admin/organizations` for verification, claim review, branch CRUD

## Public surface

- `/organizations` — directory (faceted by category, locality, jurisdiction)
- `/organizations/[slug]` — org detail (mission, contacts, branches, partnerships, programs)
- `/organizations/[slug]/branches` — branch list
- `/organizations/claim` — claim flow for editorially-seeded orgs
- `/organizations/me` — orgs I represent

## Admin surface

- `/admin/organizations` (roles: `unit_admin_organizations`, `super_admin`, `steward`, `editorial`)
- Tabs: Approved · Pending claims · Branches · Flags · Editorial drafts

## Tables (v2 cluster 7)

- `stakeholders`, `stakeholder_claims`, `stakeholder_branches`, `entity_stakeholders` (polymorphic link), `stakeholder_categories`
- See [db-v2/tables.md](../db-v2/tables.md). 4 create-now, 1 [fwd].

## Existing seed

P2.9 ships a curated **139-row India SWM ecosystem** as the cleanliness-domain seed. Future seeds per domain (health, education, livelihoods) follow the same pattern.

## Claim flow

1. User submits claim form (org slug + role + evidence URL).
2. AI screens evidence + name match → `ai_suggestions`.
3. Editorial reviews; on approve, user is granted `stakeholder_rep` for that org.
4. Claim visible in `audit_log`.

## Key journeys

- D1 (stakeholder invite response), D2 (open-invite browse), D3 (claim profile) — see [journeys.md](../journeys.md)

## Vertical-slice acceptance

- [ ] `/organizations` directory
- [ ] `/organizations/[slug]` detail with branches
- [ ] `/organizations/claim` flow
- [ ] `/admin/organizations` claim review + editorial CRUD
- [ ] Happy-path test (editorial seed → user claim → admin approve → user manages)
- [ ] RLS: only verified reps can update org profile; branches scoped to org reps
- [ ] Help articles: `/help/claim-organization`, `/help/stakeholder-roles`
