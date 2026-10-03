# ADR 010 — Deliberately SECURITY DEFINER views

> **Status:** Accepted · 12 Jun 2026
> **Decided by:** Ajay (founder)
> **Context:** DB audit 12 Jun 2026 (`.claude/plans/audit-2026-06-db.md §P2.5`)

## Context

Hard rule 10 says editorial reads go through `security_invoker = true` `_safe` views that
wrap PII in `redact_*()`. An automated audit flagged 8 views that are **not** `security_invoker`
— they are the default `SECURITY DEFINER`. This ADR records that these 8 views are deliberately
SECURITY DEFINER for a legitimate technical reason and are not a rule-10 violation.

## The 8 views

| View                      | Purpose                                       | Why SECURITY DEFINER is correct                                                                                                         |
| ------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `members_directory`       | Public directory of de-anonymised profiles    | Aggregates across `profiles` using a superset read; `security_invoker` would expose profile rows to anon that the underlying RLS blocks |
| `profile_interests`       | `user_follows` rows for a profile (public)    | Aggregates follow counts across entity types; underlying tables restrict direct row access                                              |
| `profile_interests_named` | Same, with entity name joins                  | Multi-table join requires consistent access across tables with different RLS policies                                                   |
| `entity_follow_counts`    | Per-entity follower counts                    | Aggregates `user_follows`; exposing individual follow rows would leak who follows whom                                                  |
| `hub_locality_stats`      | Content counts + follower counts per locality | Aggregates across multiple tables; anon access to the raw tables is restricted                                                          |
| `hub_category_stats`      | Same for categories                           | Same rationale as hub_locality_stats                                                                                                    |
| `hub_tag_stats`           | Same for tags                                 | Same rationale                                                                                                                          |
| `persona_counts`          | Per-persona member counts for the homepage    | Aggregates across `profiles`; individual rows have owner-only RLS                                                                       |

## Decision

These views are **not** rule-10 violations because:

1. **No PII is exposed.** Every column in these views is either a count/aggregate, a public
   slug, a locality name, or a category label. None of the PII columns enumerated in rule 10
   (phone, email, full_address, precise_geo, aadhaar_last4, pan_last4, bank_account_last4, dob)
   appear anywhere in these views.

2. **SECURITY DEFINER is required for aggregation correctness.** These are public-facing
   aggregate/directory views. With `security_invoker = true`, the view runs as the calling
   role (typically `anon` or `authenticated`), which would be denied the underlying row-level
   reads needed to compute the aggregates. DEFINER mode runs as the view owner (postgres),
   allowing the aggregate to see all rows before surfacing only the non-PII summary.

3. **The pattern is intentional and documented.** Rule 10's `security_invoker` pattern applies
   to views that expose raw entity rows to editorial reads (e.g. `locality_digest_subscribers_safe`,
   `saathi_applications_safe`). Aggregate/directory views with no PII columns are a distinct
   category.

## Future audits

When an automated audit flags a view as SECURITY DEFINER, check:

- Does it expose any column listed in rule 10? → If yes, convert to invoker + add `redact_*()`.
- Is it an aggregate/directory/count view with no PII columns? → It belongs in this ADR's
  list. Add it here rather than raising it as a finding.

Any new SECURITY DEFINER view that exposes individual rows (not aggregates) must have a
corresponding entry in this ADR justifying why it is safe.

## References

- `.claude/plans/audit-2026-06-db.md §P2.5`
- [foundations/content-traits.md](../foundations/content-traits.md)
- Migration `20260510000030_p2_finishout_pii_redaction.sql` — canonical `security_invoker` pattern
- Migration `20260612000002_saathi_applications_safe.sql` — saathi example of invoker pattern
