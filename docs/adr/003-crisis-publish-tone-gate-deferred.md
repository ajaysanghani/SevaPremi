# ADR 003 — Crisis publish tone-gate deferred to P3+

> **Status:** Accepted · 10 May 2026
> **Decided by:** Ajay (founder)
> **Supersedes / clarifies:**
>
> - The §13 risk row in [P2.0 Foundations](../../.claude/plans/p2.0-foundations.md) which asserted "Charter classifier runs on every `crisis_event` body before publish." That mitigation was written aspirationally; the prerequisites don't yet exist.
> - PR 5 in [P2.0 Finish-out](../../.claude/plans/p2.0-finishout.md) ("charter-classifier on `crisis_events` publish path") — withdrawn per this ADR. Picked up automatically when P3+ Charter Classifier work lands.

## Context

The P2.0 Foundations plan §13 listed a risk:

> **Crisis page tone drift.**
> **Mitigation:** Charter classifier runs on every `crisis_event` body before publish. Founding-Elder override path documented for rare safety overrides.

Acting on that, the [P2.0 Finish-out](../../.claude/plans/p2.0-finishout.md) plan listed PR 5: _"Wire `routeRequest('charter_classifier', { body })` gate into the crisis publish server action."_

When implementation began (10 May 2026), the prerequisites were missing:

| Prerequisite                                     | Reality                                                                                                                                                                                                                                                                                             |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/ai/src/surfaces/charter-classifier.ts` | **Does not exist.** Only `inspiration-extract.ts` and `social-drafter.ts` are wired today.                                                                                                                                                                                                          |
| `routeRequest()` in `packages/ai`                | **Does not exist.** The `packages/ai` surface is direct-call (each surface owns its `client.messages.create` invocation).                                                                                                                                                                           |
| `charter_versions` table + amendment process     | **Deferred to P3+** per [P2.4 Charter Light §187–190](../../.claude/plans/p2.4-charter-light.md): the heavy version "execute[s] `charter_versions` table, Founding Elders Council seating, amendment process, classifier in `packages/ai/src/charter-classifier/`, Three Mirrors review structure." |
| Crisis publish admin UI                          | **Does not exist.** Today `crisis_events` rows are inserted via SQL migration / direct DB action. There is no admin form whose `submit` could be gated.                                                                                                                                             |

Building any of the missing pieces in isolation violates two CLAUDE.md rules:

- _"Don't add features beyond what the task requires."_ A classifier with no caller is a feature with no caller.
- _"Don't design for hypothetical future requirements."_ The crisis admin form is a hypothetical future requirement until someone actually needs to publish a crisis event.

A defensible classifier also requires the Charter document itself to exist as the rubric — and that's P2.4 + P3+ Charter work.

## Decision

**Defer the automated tone-gate on `crisis_events` publish to P3+, when Charter Classifier ships.** Today's gates remain:

1. **Primary (DB-level, in place since P2.0).** RLS policy `crisis_events_insert_editorial` on `crisis_events` restricts INSERT to `is_editorial() OR is_content_admin()`. Anonymous, authenticated-non-editorial, and agent identities cannot insert. Mirror policy on UPDATE.
2. **Secondary (process, in place by convention).** Editorial reviews body copy before INSERT. There is no UI; today's path is a SQL migration or direct admin DB session — both human-in-the-loop.
3. **Tertiary (when crisis admin UI lands).** A `crisis_events` publish server action is added; the action calls `routeRequest('charter_classifier', { body })` before the INSERT and writes the classifier verdict to `ai_suggestions` for the editor to acknowledge.

The §13 promise is preserved as a known gap, **not** silently dropped. The Charter Classifier work plan (P3+) explicitly inherits this requirement.

## Consequences

### Positive

- **No half-baked tone classifier in `packages/ai`.** The Charter Classifier is a load-bearing component (used by stories, crisis pages, comments, social drafts, possibly more). Building it without the Charter rubric would produce a classifier whose criteria drift on every prompt change.
- **No half-baked crisis publish UI.** When the form is needed, it'll be designed against real editorial workflow needs, not against a placeholder gate.
- **Honest with §13.** The risk row remains live in `p2.0-foundations.md`; readers see the deferral via this ADR.

### Negative

- **Tone drift on crisis pages remains a process risk** until P3+. Mitigation: the editorial-only RLS gate already in place; the small editorial team; the convention that crisis copy is reviewed before INSERT.
- **`p2.0-foundations.md` §13 is now a partial-promise** until P3+ closes it. Cross-referenced from this ADR; the plan stays as-shipped but is annotated.

### Neutral

- **PR 5 in the finish-out plan is withdrawn.** The remaining 4 PRs (PII redaction, Vastra waitlist, reactions backfill audit — already shipped as PR 4 — and Lighthouse CI) are unaffected.
- **Re-trigger for revisit:** when any of the following lands, this deferral closes naturally:
  - Charter Classifier ships in `packages/ai/src/surfaces/charter-classifier.ts` (P3+).
  - A `/admin/crisis/declare` form ships.
  - The first real `crisis_events` declaration happens through a UI rather than a SQL migration.

## Implementation gating

This ADR ships **no code**. The work it defers is governed by:

| Phase          | Work                                                                                                                                                                                                                     | Depends on                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| **P2.4**       | Charter Light: short-form Charter document published at `/charter`. Establishes the rubric.                                                                                                                              | (Drafted; not shipped.)                                  |
| **P3+**        | Charter Classifier surface (`packages/ai/src/surfaces/charter-classifier.ts`) + heavyweight `charter_versions` table + Founding Elders amendment process per [P2.4 §187–190](../../.claude/plans/p2.4-charter-light.md). | Charter Light shipped; first concrete classifier rubric. |
| **P3+ follow** | Crisis publish admin UI at `/[locale]/admin/crisis/declare` (or similar). Server action calls Charter Classifier; verdict goes to `ai_suggestions` for editorial acknowledgement.                                        | Charter Classifier shipped.                              |

When the third row lands, §13 of `p2.0-foundations.md` is closed.

## References

- [P2.0 Foundations](../../.claude/plans/p2.0-foundations.md) §13 — the original mitigation claim deferred by this ADR.
- [P2.0 Finish-out](../../.claude/plans/p2.0-finishout.md) PR 5 — withdrawn by this ADR.
- [P2.4 Charter Light](../../.claude/plans/p2.4-charter-light.md) §187–190 — destination for the heavy Charter Classifier work.
- [Blueprint 06 §3](../../.claude/plans/blueprint-06-voice-media-house-slow-news.md) — Slow News double-pass; Charter classifier role in publish pipeline.
- Existing `packages/ai/src/surfaces/social-drafter.ts` — shape that the future `charter-classifier.ts` will follow.
- Existing RLS: `supabase/migrations/20260428000010_p2_foundations.sql` (`crisis_events_insert_editorial`, `crisis_events_update_editorial`).
