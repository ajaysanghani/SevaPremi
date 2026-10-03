# Sneh Milan

## Purpose

Local meetups and events — the in-person engagement layer. A Sneh Milan is hosted by a Saathi / Mentor / Local Circle and attended by anyone. Generates attendance certificates that count toward Saathi seasoning hours.

## Personas served & primary CTA

- Concerned Citizen → "RSVP"
- Volunteer → "RSVP and bring a friend"
- Connector → "Host a Sneh Milan"
- Saathi / Mentor → "Host and verify attendance"
- Operating team → `/admin/sevamilan` for moderation, refunds, attendance audit

## Public surface

- `/sevamilan` — discover (locality + date filters)
- `/sevamilan/[slug]` — event detail + RSVP
- `/sevamilan/host` — create event (gated to verified hosts)
- `/sevamilan/me` — my RSVPs and attendance log

## Admin surface

- `/admin/sevamilan` (roles: `unit_admin_sevamilan`, `super_admin`, `steward`)
- Tabs: Upcoming · Past · Hosts · Refunds · Suspicious activity

## Tables (v2 clusters 9 + 10)

- `events`, `event_rsvps` (cluster 10)
- `local_circles` (cluster 9) — hosting circle linkage
- `attendance_records` (cluster 10 or 11 — confirm in P3.0)

See [db-v2/tables.md](../db-v2/tables.md).

## Revenue model

- Free events by default
- Paid events: host sets price, SevaPremi takes 5% platform fee (deducted via Razorpay route)
- Cancellation: full refund up to 48h before; non-refundable after

## Key journeys

- A4 (RSVP), B3 (host an event) — see [journeys.md](../journeys.md)

## Vertical-slice acceptance

- [ ] `/sevamilan` listing with locality + date filters
- [ ] `/sevamilan/[slug]` detail + RSVP
- [ ] `/sevamilan/host` create flow
- [ ] `/admin/sevamilan` moderation queue
- [ ] Certificate-on-attend (PDF in `documents` bucket, links to Saathi hours)
- [ ] Happy-path test (host → publish → RSVP → mark attended → cert issued)
- [ ] RLS: only the host or admin can update event metadata; RSVPs visible to host only
- [ ] Help articles: `/help/sevamilan`, `/help/attendance-certificate`
