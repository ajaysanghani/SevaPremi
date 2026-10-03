# SevaYatra

## Purpose

Curated journeys with purpose — pilgrimages, study tours, exposure visits to working models (Anand cooperative, Auroville sustainability, Khadi villages, etc.). Yatras run on a calendar; participants register; hosts handle on-ground logistics.

## Personas served & primary CTA

- Concerned Citizen → "Browse Yatras"
- Member (SevaPremi) → "Register" (member discount)
- Connector / Changeleader → "Host a Yatra"
- Operating team → `/admin/sevayatra` for vetting hosts, refunds, safety review

## Public surface

- `/sevayatra` — calendar view of upcoming Yatras
- `/sevayatra/[slug]` — Yatra detail (itinerary, host, cost, capacity)
- `/sevayatra/host` — propose a Yatra (gated: must be Saathi / Mentor / vetted org)
- `/sevayatra/me` — my registrations

## Admin surface

- `/admin/sevayatra` (roles: `unit_admin_sevayatra`, `super_admin`, `steward`)
- Tabs: Calendar · Pending hosts · Bookings · Refunds · Incidents

## Tables (v2 cluster 23 [fwd])

- `yatras`, `yatra_registrations`, `yatra_itineraries` — see [db-v2/tables.md](../db-v2/tables.md)
- Forward tables; create on-ship in P3.4

## Revenue model

- Per-Yatra pricing set by host
- SevaPremi takes 10% (higher than SevaMilan because of vetting + safety overhead)
- Refund: 14-day full; 50% within 14–7 days; non-refundable < 7 days
- Member discount: 10% off (funded from SevaPremi's cut)

## Key journeys

- New journey class (Y1: discover Yatra, Y2: host Yatra) — to be added to [journeys.md](../journeys.md) in P3.4

## Vertical-slice acceptance

- [ ] `/sevayatra` calendar
- [ ] `/sevayatra/[slug]` detail + register
- [ ] `/sevayatra/host` propose flow
- [ ] `/admin/sevayatra` host vetting + booking ops
- [ ] Razorpay checkout with member discount
- [ ] Happy-path test (host propose → admin approve → user register → complete)
- [ ] RLS: host sees own registrations only; admin sees all
- [ ] Help articles: `/help/sevayatra`, `/help/host-a-yatra`
