# Offline Collaborations

## Purpose

Partnerships with **physical institutions** — colleges, clubs, RWAs, faith bodies, cooperatives — that surface SevaPremi work at their venues, mobilize their members, or co-host SevaMilans. Distinct from `Seva Organizations` (any org) by being **institutional and active**.

## Personas served & primary CTA

- Concerned Citizen → "Find a college / club doing seva work near me"
- College / Club / Institution rep → "Partner with SevaPremi"
- Connector → "Connect SevaPremi to my institution"
- Operating team → `/admin/collaborations` for MOU management

## Public surface

- `/collaborations` — directory of partner institutions (faceted by type + locality)
- `/collaborations/[slug]` — partner detail (active programs, contact, co-hosted events)
- `/collaborations/partner` — apply for partnership

## Admin surface

- `/admin/collaborations` (roles: `unit_admin_collaborations`, `super_admin`, `steward`)
- Tabs: Active partners · Pending · MOUs · Co-hosted events

## Tables (v2 cluster 7)

- Reuses `stakeholders` with a `stakeholder_type` of `institution`
- Plus `partnerships` (MOU dates, scope, status, signed_doc_url)
- See [db-v2/tables.md](../db-v2/tables.md)

## MOU contract

- A partnership has a signed MOU stored in `documents` bucket.
- MOUs have a duration (typically 12–36 months) and can be renewed.
- Partner gets: branded partner page, ability to host SevaMilans, member discount on SwaVikas for their members.
- SevaPremi gets: access to their venue, member mobilization, co-branding on programs.

## Revenue model

- No direct revenue. Mobilization + venue access are the value exchange.
- Indirect: drives Saathi recruitment + Membership signups via partner channels.

## Key journeys

- New journey O1 (find partner), O2 (apply for partnership) — add in P3.3

## Vertical-slice acceptance

- [ ] `/collaborations` directory
- [ ] `/collaborations/[slug]` detail with MOU summary
- [ ] `/collaborations/partner` application
- [ ] `/admin/collaborations` MOU CRUD + signed_doc upload to `documents`
- [ ] Happy-path test (institution apply → MOU signed → partner page live → co-host event)
- [ ] RLS: partnership owner (rep) + admin only
- [ ] Help articles: `/help/partner-institution`
