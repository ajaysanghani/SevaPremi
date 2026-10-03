# Samaj Vikas

## Purpose

Self-development surface — a directory of **practices** (Meditation, Yoga, Jeevan Vidya, and more) that
run as **local sessions across India**. Same "one format, many localities" model as
[SevaMilan](sevamilan.md): a visitor picks a practice format and sees its chapters near→far, then joins
a session. Reframed 20 Jun 2026 from the earlier LMS/course concept — see
[ADR 013](../adr/013-circle-formats-multi-locality.md).

> **Reframe note.** Samaj Vikas was previously planned as a learning-management surface (tracks, courses,
> lessons, enrollments, certificates — cluster 11, never built). That LMS is **deferred, not deleted**;
> if structured learning returns it comes back via its own ADR. The `swavikas_track` / `swavikas_module`
> entity-type values stay in the polymorphic enums (unused, harmless).

## Model — Format → Chapter → Session

- **Format** (the practice) — a `circle_formats` row with `unit = 'swavikas'` (Meditation, Yoga, Jeevan
  Vidya…). Editorially curated; admin-governed.
- **Chapter** (a local group) — a `local_circles` row carrying `format_id`, anchored to one locality.
- **Session** (a dated meet) — a `local_circle_meetups` row under a chapter.

Shared with SevaMilan: the `circle_formats` catalog, the near→far discovery query, and the
State / District / Current-Location filter. The only difference between the two units is the format's
`unit` discriminator.

## Personas served & primary CTA

- Concerned Citizen → "Find a practice near you"
- Member → "Join a session"
- Connector → "Start a {practice} in your locality" (open authoring → becomes chapter host)
- Saathi / Mentor → "Host and verify attendance"
- Operating team → `/admin/formats` (curate formats, moderate chapters)

## Public surface

- `/swavikas` — **format wall**: the curated practices (`unit='swavikas'`), each card showing chapter
  count + next session teaser.
- `/swavikas/[format-slug]` — **format detail**: chapters near→far + State/District/Current-Location
  filter; each row shows locality, distance, next session.
- `/local-circles/[slug]` — **chapter detail** (shared with SevaMilan): about + members + upcoming
  sessions + join.

> Standardised to lowercase `/swavikas` (was `/Samaj Vikas` in the old LMS spec).

## Admin surface

- `/admin/formats` (unified with SevaMilan; filter by `unit`) — format CRUD (draft→active→archive),
  reorder, chapter moderation. Roles: `unit_admin_swavikas`, `super_admin`, `steward`.

## Pricing

Default **free / ₹0**. Provision for paid is carried in nullable columns (ADR 013 D4): `pricing_model`
escalates `free → pwyw → fixed`; `collection_mode` escalates `none → offline → online`. Pay-what-you-wish
and offline collection are **recorded, not custodied** (non-custody rule 6); online collection (Razorpay)
is deferred to a CA/GST-gated money slice.

## Tables (v2 — reuses cluster 9)

- `circle_formats` (new, shared) · `local_circles` (+ `format_id`) · `local_circle_meetups`
- See [ADR 013](../adr/013-circle-formats-multi-locality.md) and
  [.claude/plans/p3.11-formats-multi-locality.md](../../.claude/plans/p3.11-formats-multi-locality.md).

## Vertical-slice acceptance

- [ ] `circle_formats` catalog + `local_circles.format_id` + pricing columns + RLS + negative test
- [ ] Near→far discovery RPC (`circles_for_format`) + State/District/Current-Location filter
- [ ] `/swavikas` format wall
- [ ] `/swavikas/[format-slug]` chapters near→far
- [ ] `/admin/formats` format CRUD + chapter moderation (shared with SevaMilan)
- [ ] "Start a practice in your locality" open-authoring funnel
- [ ] Happy-path test (browse format → see chapters near→far → open chapter → join session)
- [ ] RLS: public sees only active formats + active chapters; admins see all
