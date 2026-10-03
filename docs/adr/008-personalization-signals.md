# ADR 008 — Personalization Signals

**Status:** Accepted  
**Date:** 10 Jun 2026  
**Author:** Ajay Sanghani (founder)  
**Branch:** feat/p3.1-profile-builder-v2

---

## Context

The Intent layer (one of SevaPremi's three layers) drives content personalization and CTA visibility. The existing implementation asked members to self-classify into persona jargon (leader / connector / innovator…) up front as the primary signal — before any concrete preferences were expressed. Founder feedback on 10 Jun 2026: this approach is wrong because:

1. Abstract role labels (personas) mean nothing to a new member who hasn't yet done anything on the platform.
2. Location, problem categories, and topics (tags) are concrete, immediately meaningful signals that members can give accurately on day one.
3. Personas are valuable for the CTA engine (Hard Rule 11) but should emerge from participation, not be declared in the onboarding wizard.

## Decision

**Personalization is a composite signal, not a single-axis personas declaration.** The matching layer will draw on:

| Signal                                | Source                                  | Phase available       |
| ------------------------------------- | --------------------------------------- | --------------------- |
| Personal profile (name, tagline, bio) | `profiles`, `profiles_i18n`             | Now                   |
| Primary location                      | `profiles.primary_locality_id`          | Now                   |
| Problem categories                    | `user_follows` (entity_type='category') | Now                   |
| Topics / tags                         | `user_follows` (entity_type='tag')      | Now (Phase 3)         |
| Platform participation                | actions, missions, reactions            | Later date (Phase 4+) |

Personas remain in the data model and continue to power the CTA engine (Hard Rule 11 unchanged). Every member starts with the silent default `['sevapremi']` / `'sevapremi'`. The persona picker is removed from the mandatory onboarding wizard and moved to an optional "Roles" card on the profile edit page.

## Consequences

### Wizard restructure (Phase 3)

The 5-step `PersonaBuilderWizard` (personas → default persona → identity → places → locality) is replaced with a 3-step `ProfileBuilderWizard`:

1. **You** — display name (prefilled), avatar upload, tagline; bio as optional collapsed field.
2. **Where** — primary locality search; optionally add more places with "I live here" / "I serve here" chips.
3. **What you care about** — problem category chips + tag search.

### Data model (freeze-safe)

No new tables. The only schema change is widening `profile_interests` view to include `entity_type='tag'` (the `user_follows` CHECK already allows 'tag' per ADR 007). This is a `CREATE OR REPLACE VIEW` — classified safe under the v2 freeze.

### interestSchema

`packages/validators` `interestSchema.entityType` enum gains `'tag'` as the fourth value. This is additive and retro-safe (no existing UI wrote tag follows before this ADR).

### Welcome flow alignment

The post-signup welcome wizard (`/welcome`) is aligned to the same 3-step vocabulary: you → locality → what you care about. The persona picker step is replaced with a categories + tags step. Personas are still saved silently with the default value.

### Sensitive categories

No special hide/consent handling in Phase 3. Sensitive categories behave identically to any other. Revisit post-pilot.

### Tag follows visibility

Tag follows are public from day one. Confirmed retro-safe: no existing UI wrote tag follows before this ADR.

## Alternatives considered

**Keep personas as the primary signal, improve the UX.** Rejected: labels like "innovator" are intrinsically ambiguous across cultures. Location and categories are universally concrete.

**Remove personas entirely.** Rejected: personas are the contractual basis for the CTA engine (Hard Rule 11). Removing them would require an ADR to redesign the CTA registry, which is out of scope for Phase 3.

**Add participation signals now.** Deferred to Phase 4+. Phase 3 focuses on day-one signals members can express without any prior activity.
