# Webinars

## Purpose

Online events — recorded or live — for community education, expert panels, mission updates, council Q&As. Distinct from SevaMilan (in-person) and SwaVikas (structured courses).

## Personas served & primary CTA

- Concerned Citizen → "Register for upcoming webinar"
- Volunteer / Member → "Join live" / "Watch recording"
- Domain Expert → "Host a webinar"
- Operating team → `/admin/webinars` for scheduling, hosting, recording archive

## Public surface

- `/webinars` — listing (upcoming + past with recordings)
- `/webinars/[slug]` — detail + register + (post-event) recording embed
- `/webinars/host` — propose a webinar (gated)

## Admin surface

- `/admin/webinars` (roles: `unit_admin_webinars`, `super_admin`, `editorial`)
- Tabs: Upcoming · Live now · Past · Pending · Recording links

## Tables (v2 cluster 10 [fwd])

- `webinars`, `webinar_registrations`, `webinar_recordings` — see [db-v2/tables.md](../db-v2/tables.md)
- Forward tables in cluster 10 (events); create on-ship in P3.3

## Streaming

- Use external streaming (YouTube Live / Zoom). SevaPremi stores the link, not the stream.
- Recording URL stored after the event; surfaced on detail page.

## Revenue model

- Free by default (community service)
- Optional ticketed webinars (₹100–₹500) with SevaPremi taking 5%

## SEO

JSON-LD `Event` (live) → `VideoObject` (recording).

## Key journeys

- New journey W1 (register), W2 (host) — add in P3.3

## Vertical-slice acceptance

- [ ] `/webinars` listing
- [ ] `/webinars/[slug]` detail + register
- [ ] `/webinars/host` propose flow
- [ ] `/admin/webinars` scheduling
- [ ] Recording link post-event
- [ ] Happy-path test (propose → approve → register → recording archived)
- [ ] RLS: host sees own registrations; admin sees all
- [ ] Help articles: `/help/webinar`, `/help/host-a-webinar`
