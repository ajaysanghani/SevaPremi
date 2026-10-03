# DB Audit — 12 Jun 2026

Full-perspective audit of the SevaPremi database layer (91 migrations, 142 tables).
Method: repo-wide static analysis (4 parallel sweeps: grants, PII rule-10, content-traits
contract, migration hygiene) + live checks (RLS coverage script, schema-parity workflow,
anon REST probes against Test). Findings verified, not just reported — every P0/P1 item
below has direct evidence.

## What passed ✅

- **RLS coverage**: all 142 tables have `ENABLE ROW LEVEL SECURITY` (`.github/scripts/check-rls-coverage.sh`).
- **Schema parity**: Live matches Test, 1,619 columns checked (run 27399112845, 12 Jun 2026).
- **BOM bytes**: none remaining in any migration.
- **SECURITY DEFINER hygiene**: every definer function pins `search_path = public`. No privilege-escalation surface.
- **Function volatility**: all 7 `redact_*` + `coarsen_geo` are `IMMUTABLE PARALLEL SAFE`; RLS helpers (`auth_can_see`, `can_moderate`, `is_verifier`) are `STABLE`.
- **FK indexes**: hot-table FK columns (content, posts-era, circles, follows) all covered.
- **Triggers**: engagement counters short-circuit on entity_type, clamp with `greatest(0, …)`; state machines RAISE properly.
- **PII high-severity**: zero — no PII column is reachable through a broad (`USING (true)`) policy; all PII tables gate to owner + editorial.

## P0 — Missing GRANTs: 7 objects, 1 live prod bug

**Verified empirically**: anon REST probes against Test return `42501 permission denied`
for all seven. Live ran the same migrations → same state. The catch-all
`20260526000001_v2_grants.sql` is per-object (no `ALTER DEFAULT PRIVILEGES` exists
anywhere), and none of these 7 appear in it or any later migration.

| Object                          | Type  | Created in     | Intended audience                         | Impact today                                                                                                                                          |
| ------------------------------- | ----- | -------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profile_places_safe`           | view  | 20260525000001 | anon + authenticated                      | **LIVE BUG** — queried by `apps/web/app/[locale]/u/[username]/page.tsx:496` via anon client; Places section silently never renders on public profiles |
| `content_features`              | table | 20260523000005 | anon + authenticated (RLS `USING (true)`) | latent — not yet queried by app                                                                                                                       |
| `retrospectives`                | table | 20260523000005 | anon + authenticated (public read)        | latent — stories page still on sample data                                                                                                            |
| `content_duplicate_suggestions` | table | 20260523000005 | authenticated                             | latent                                                                                                                                                |
| `meeting_places_safe`           | view  | 20260523000010 | anon + authenticated                      | latent                                                                                                                                                |
| `stakeholders_safe`             | view  | 20260523000008 | authenticated (editorial)                 | latent — admin paths likely on service role                                                                                                           |
| `digest_subscriptions_safe`     | view  | 20260523000002 | authenticated (editorial)                 | latent                                                                                                                                                |

**Fix** (one migration, mirrors the `c8_circles_missing_grants` pattern):

```sql
-- 202606120000XX_missing_grants_audit.sql
grant select on public.profile_places_safe        to anon, authenticated;
grant select on public.meeting_places_safe        to anon, authenticated;
grant select on public.content_features           to anon, authenticated;
grant select on public.retrospectives             to anon, authenticated;
grant insert, update on public.retrospectives     to authenticated;
grant select, insert, update on public.content_duplicate_suggestions to authenticated;
grant select on public.stakeholders_safe          to authenticated;
grant select on public.digest_subscriptions_safe  to authenticated;
```

**Kill the failure class** (3rd incident: solution_details #113-era, c8_circles, now this):
extend `.github/scripts/check-rls-coverage.sh` (or add a sibling script) to fail CI when a
`CREATE TABLE`/`CREATE [OR REPLACE] VIEW` in the final migration state has no GRANT in
that migration or a later one.

## P1 — Real gaps to schedule

### 1. `saathi_applications` has PII but no `_safe` view (hard rule 10 violation)

Columns: `phone`, `email`, `date_of_birth`, `legal_full_name`, `aadhaar_last4`,
`aadhaar_full_encrypted`. Admin/editorial policies (`sa_select_admin`) read the **raw**
table — rule 10 requires editorial reads via a `security_invoker` `_safe` view wrapping
PII in `redact_*()`. All needed redact functions already exist in C0. Ship
`saathi_applications_safe` before any further admin-surface work on applications.

### 2. Polymorphic CHECK asymmetries (final-state matrix built from all 91 migrations)

Confirmed inconsistencies, not style nits:

- **`media.entity_type` missing `swavikas_track`** — peers (entity_tags, comments,
  user_follows) carry both SwaVikas types. The 20260609000001 casing fixup touched
  comments/media/entity_tags but never widened media. A track cover image cannot be
  attached today.
- **`entity_stakeholders` narrowest** (3 types: content, action_circle, mission) — no
  `event` or `local_circle`, although events have stakeholder hosts in the product model.
- **`endorsements` allows `'organization'`** while every other accessory uses
  `'stakeholder'` — likely the same concept under two names; one of them is wrong.
- **No `auth_can_see()` arm** for `category`, `planning_region` (followable via
  user_follows), `organization` (endorsable), `subproject` (metric-able). Today these
  rely on each accessory's own policy; if any accessory ever routes through
  `auth_can_see`, these types fall through.
- **ADR 006 says "9 CHECKs widened"; migration widened 8.** The 9th candidates
  (`reactions`, `flags`, `moderation_actions`) have **no CHECK at all** — free-text
  `entity_type`. Decide: add CHECKs (consistency) or document free-text as intended
  (flags/moderation arguably should accept anything).

### 3. RLS negative-test coverage gap (hard rule 1 drift)

~35–50 of 127 created tables are never referenced in any test under
`packages/db/src/__tests__/` (the raw list of 50 includes some dropped P1 `post_*`
tables and grep artifacts; the v2 cluster suites cover clusters, not every table).
Notable untested live tables: `locality_digest_subscribers` (the PII canonical example),
`local_circle_members/meetups/rsvps`, `action_circle_members/problems`,
`entity_stakeholders`, `milestones`, `tasks`, `help_articles`, `membership_tiers`,
`rate_limit_counters`, `tag_registry`. Suggest one session: a generated matrix test that
asserts anon/authenticated write-denial per table (cheap, catches the worst class).

## P2 — Decide and document

### 4. `docs/foundations/content-traits.md` describes a contract no table follows

Zero entity tables implement the 17-column header verbatim (content has its own
26-column shape; circles/missions/events each diverge), and **no table uses the
`entity_status` enum** — every entity has a bespoke status set. With DB v2 frozen to
2027-05, the schema won't move → **rewrite the doc to describe reality** (header as a
"family resemblance" + per-table status enums), or future slices will keep being built
against a fictional contract.

### 5. 8 views are default `SECURITY DEFINER` (no `security_invoker = true`)

`members_directory`, `profile_interests`, `profile_interests_named`,
`entity_follow_counts`, `hub_locality_stats`, `hub_category_stats`, `hub_tag_stats`,
`persona_counts`. These bypass underlying-table RLS by design (aggregates/directory) —
probably intentional, but rule 10's pattern is invoker views; an ADR-level note saying
"these N views are deliberately definer because they expose only aggregate/public
columns" would close the question and stop future audits re-flagging it.

### 6. `aadhaar_full_encrypted` is an unencrypted bytea placeholder

Acceptable now (nothing collected), but pgsodium wiring must land **in the same
migration** as the first write path — same for future `pan_*`/`bank_*` columns
(youth/partner payouts). Add to the payouts slice definition-of-done.

## P3 — Ops notes

- **GitHub Actions Node 20 deprecation**: runners force Node 24 on **16 Jun 2026**
  (4 days). `pnpm/action-setup@v4` flagged in schema-parity run annotations. Bump/pin
  across workflows.
- No `ALTER DEFAULT PRIVILEGES` exists — fine (explicit grants are auditable), but that
  makes the CI grant-check above the load-bearing safety net.

## Suggested order of work

1. **Today**: P0 grants migration (fixes live profile Places bug) + CI grant-coverage check in the same PR.
2. **This week**: `saathi_applications_safe` view; Node-24 action bumps.
3. **Next slice sessions**: CHECK-asymmetry cleanup migration (media += swavikas_track; organization↔stakeholder decision); RLS write-denial matrix test.
4. **Docs session** (pairs with the docs-drift audit): rewrite content-traits.md to match reality; ADR note for definer views; ADR-006 erratum (8 not 9).
