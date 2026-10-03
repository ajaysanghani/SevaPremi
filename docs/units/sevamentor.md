# SevaMentor

## Purpose

Mentorship layer — pairs Saathis (and members) with subject-matter mentors for guided growth on the 500h Seasoning ladder. Mentors are typically Mentor-Saathi tier (500h+) or laterally credentialed Domain Experts.

## Personas served & primary CTA

- Trainee Saathi → "Find a mentor"
- Domain Expert / Mentor Saathi → "Mentor someone" (accept requests)
- Steward → Oversee mentorship pairs in their scope
- Operating team → `/admin/sevamentor` for vetting mentors, dispute resolution

## Public surface

- `/sevamentor` — find a mentor (faceted by domain + locality + availability)
- `/sevamentor/[slug]` — mentor profile (specialties, hours offered, languages)
- `/sevamentor/me` — my mentor / my mentees + session log
- `/sevamentor/become` — apply to be a mentor

## Admin surface

- `/admin/sevamentor` (roles: `unit_admin_sevamentor`, `super_admin`, `steward`)
- Tabs: Mentors · Pending applications · Active pairings · Sessions · Disputes

## Tables (v2 cluster 13)

- `mentor_profiles`, `mentorship_requests`, `mentorship_pairings`, `mentorship_sessions`
- See [db-v2/tables.md](../db-v2/tables.md). Folded into the saathi field network cluster.

## Contract

- A mentor must hold either: Mentor-Saathi (500h Seasoning) **or** a relevant authority badge (e.g., `verified_doctor` for health mentorship).
- Each mentorship pairing has a defined scope (domain + duration + meeting cadence).
- Session logging is mentor-initiated; counts toward both parties' hour ladder (mentor as Coordinator function, mentee as Trainee).
- Disputes route to Steward in scope.

## Revenue model

- Free for SevaPremi members.
- Mentors can opt-in to a paid track (₹500/session) with SevaPremi taking 10%; default is free.

## Key journeys

- New journey M1 (find mentor), M2 (be a mentor), M3 (log session) — add in P3.2

## Vertical-slice acceptance

- [ ] `/sevamentor` listing
- [ ] `/sevamentor/[slug]` profile
- [ ] `/sevamentor/me` dashboard
- [ ] `/sevamentor/become` application
- [ ] `/admin/sevamentor` admin queue
- [ ] Session log → hour ladder credit
- [ ] Happy-path test (apply → vetted → requested → paired → session logged)
- [ ] RLS: mentor sees own mentees only; pairings visible to both parties + steward
- [ ] Help articles: `/help/find-a-mentor`, `/help/be-a-mentor`
