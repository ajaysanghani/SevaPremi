# SevaSaathi

## Purpose

Volunteer pipeline — turning interested citizens into officially badged field operators. End-to-end paper-trailed flow: apply → review → offer letter → field work → completion → certificate → public verify. Saathis are the operational backbone of the network.

## Status

**Partially shipped** (P2.7.2, PR #37, commit `aeaadf5`, 09 May 2026). Tables exist in cluster 13; routes live at `/saathi/apply`, `/saathi/dashboard`, `/admin/saathi/applications`, `/admin/saathi/mentees`, `/verify/saathi/[cert_id]`. Pending: live `super_admin` grant; flow polish in P3.2.

## Personas served & primary CTA

- Concerned Citizen → "Become a Saathi" (apply)
- Applicant → "Track my application"
- Mentor → "Review my mentees"
- Operating team → `/admin/saathi` for application review + completion sign-off

## Public surface

- `/be-a-sevapremi-saathi` — landing
- `/saathi/apply` — application form
- `/saathi/dashboard` — application status + assigned mentor
- `/verify/saathi/[cert_id]` — public certificate verification (no locale prefix)

## Admin surface

- `/admin/saathi/applications` (roles: `saathi_admin`, `super_admin`)
- `/admin/saathi/mentees` — mentor view of own mentees

## Tables (v2 cluster 13)

- `saathi_applications`, `saathi_assignments`, `saathi_completions`, `saathi_certificates`
- Aadhaar in `private-evidence`, photo in `user-uploads`, cert PDF in `documents`
- See [db-v2/tables.md](../db-v2/tables.md)

## State machine

`submitted → under_review → approved → completion_requested → completed`
Branches: `rejected`, `withdrawn`, `expired`. All transitions through SECURITY DEFINER functions; never raw UPDATE.

## Three-axis role model

Per [saathi-hierarchy.md](../saathi-hierarchy.md):

- **Axis A (Seasoning):** Trainee 10h → Saathi 30h → Senior 100h → Lead 250h → Mentor 500h
- **Axis B (Mandate):** Neighbourhood → Country (geographic scope grants)
- **Axis C (Function):** Doer / Coordinator / Steward / Governance (derived)

## P3.2 slice scope (finish flow)

- [ ] Wire `under_review → approved` admin action (currently manual)
- [ ] Offer-letter PDF re-render on approval
- [ ] Mentor sign-off → completion certificate flow polish
- [ ] Hour-ladder integration with SevaMilan attendance + circle activity
- [ ] Help articles: refresh `/help/saathi-application`, `/help/saathi-certificate`

## Revenue model

- Free to apply, free to become. No fee.
- Indirect: Saathis drive membership conversion + Kendra operation + event hosting.

## Key journeys

- C3 (subproject-lead), E1 (submit credentials) — see [journeys.md](../journeys.md)
