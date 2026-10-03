# Database deploy gate model

> Last updated: 12 May 2026.
>
> How SevaPremi's database migrations move from Test to Live, what
> protects against accidental data loss, and what gets automated vs.
> what stays in human hands.

---

## TL;DR

- **Test deploys are automatic** on every merge to `main` that touches
  migrations.
- **Live deploys are gated by required human reviewer approval on the
  `supabase-live` GitHub Environment.** This is the actual safety
  control. It cannot be bypassed by Claude or any automation.
- **The trigger for the Live deploy can be automatic for safe
  migrations** — the workflow auto-fires a `workflow_dispatch` after
  Test passes, and you get a notification to approve. For destructive
  migrations, the dispatch must still be filed manually.
- **A classifier** at `packages/db/scripts/check-migration-safety.ts`
  decides safe vs. destructive based on SQL patterns.

The phrase from the original runbook still holds: **automation can
submit; only humans approve**.

---

## The flow

### On merge to `main` (migration files changed)

1. CI runs `pnpm verify` + the policy checks (`guardrails.yml`).
2. `db-deploy.yml` triggers:
   - **Job `classify`** — runs the migration safety linter, emits
     `requires_human_gate=true|false`.
   - **Job `deploy-test`** — links to Test, runs `supabase db push`,
     runs seeds.
   - **Job `auto-dispatch-live`** — runs after `deploy-test`. If the
     migration set is all-safe, fires a `workflow_dispatch` event
     against the same workflow with `env=live`. If destructive,
     skips and prints a step-summary saying "manually dispatch."
3. If the auto-dispatch fired, a new run of `db-deploy.yml` starts
   for `deploy-live`. That job uses `environment: supabase-live`,
   which is configured in repo Settings → Environments to require
   your approval. **The job pauses. You approve. The job runs.**

### On a PR with migration files

1. `migration-safety.yml` runs.
2. The classifier inspects only the diff (files changed in this PR).
3. A sticky PR comment is posted/updated with the verdict and any
   destructive findings (file + line + pattern).
4. Reviewer sees the verdict before merging.

### Manual dispatch (always available)

You can always file a `workflow_dispatch` against `db-deploy.yml` with
`env=live` regardless of the classifier. This is the path for
destructive migrations and for any off-cycle work.

---

## What counts as "safe" vs. "destructive"

### Safe (auto-dispatch eligible)

| Pattern                                                                         | Why                                 |
| ------------------------------------------------------------------------------- | ----------------------------------- |
| `CREATE TABLE`                                                                  | New object, no data touched         |
| `CREATE INDEX [CONCURRENTLY]`                                                   | No lock                             |
| `CREATE OR REPLACE FUNCTION / VIEW`                                             | Idempotent                          |
| `CREATE POLICY`                                                                 | Adds RLS                            |
| `CREATE TRIGGER`                                                                | New behaviour                       |
| `CREATE TYPE`                                                                   | New enum or composite type          |
| `CREATE EXTENSION IF NOT EXISTS`                                                | Idempotent                          |
| `ALTER TABLE … ADD COLUMN … NULL`                                               | No row rewrite                      |
| `ALTER TABLE … ADD CONSTRAINT … NOT VALID`                                      | No scan                             |
| `COMMENT ON`                                                                    | Metadata only                       |
| `INSERT … ON CONFLICT DO NOTHING / UPDATE`                                      | Idempotent seed                     |
| `DROP POLICY / TRIGGER / CONSTRAINT / INDEX / VIEW / FUNCTION / TYPE IF EXISTS` | Idempotent recreation, no data loss |
| Statements inside `$$ … $$` function bodies                                     | Opaque until function is called     |

### Destructive (manual dispatch required)

| Pattern                                                | Why                                                |
| ------------------------------------------------------ | -------------------------------------------------- |
| `DROP TABLE` (with or without IF EXISTS)               | Data loss if the table existed                     |
| `DROP COLUMN`                                          | Data loss                                          |
| `DROP X` (metadata) without IF EXISTS                  | Could fail mid-deploy and leave inconsistent state |
| `ALTER COLUMN … TYPE …`                                | Full table rewrite, possible data loss             |
| `ALTER COLUMN … SET NOT NULL`                          | Full scan; fails if any null exists                |
| `ALTER TABLE … RENAME` / `RENAME COLUMN` / `RENAME TO` | Breaks consumers that cache schema                 |
| `TRUNCATE`                                             | Data loss                                          |
| Top-level `DELETE FROM …`                              | Bulk data removal                                  |
| Top-level `UPDATE … SET …`                             | Backfill — needs human attention                   |
| `ALTER POLICY`                                         | RLS weakening risk                                 |
| `REVOKE`                                               | Access removal                                     |
| `ALTER ROLE`                                           | Privilege change                                   |

Comments (`--` and `/* */`) are stripped before matching, so you can
document destructive patterns in commentary without triggering a
false-flag. Dollar-quoted function bodies are also stripped — an
`UPDATE` inside a `CREATE FUNCTION` is a literal, not a migration
statement.

---

## What the gate actually protects

The `supabase-live` GitHub Environment requires you (and any future
co-owner) to click **Approve** on the pending job before it runs.
This protects against:

- Bad migration destroying user data
- RLS regression exposing PII
- Schema/data race on multi-step migrations
- Backfill running against the wrong rows
- An accidental commit to `main` that includes a migration you
  didn't mean to ship

The gate does NOT protect against:

- Subtle logic bugs in a "safe" migration (e.g., a `CREATE POLICY`
  that's wider than intended). For these, the PR review + RLS
  negative tests are the safety net.

---

## When the classifier is wrong

The catalog biases toward **false positives** — flagging something
destructive when it isn't. False positives are cheap: you click
approve, same as before. False negatives — auto-dispatching a real
destructive op — are the only real risk and the catalog is written
to catch them.

If you hit a false positive that's truly safe (e.g., a one-off
backfill where you've verified the row count), file the dispatch
manually. The behavior is the same as the pre-relax flow.

If you hit a false **negative** (auto-dispatched a migration that
shouldn't have been), the gate still caught it — you saw it on the
approval screen with the `supabase-live` warning. Click decline,
then update `packages/db/scripts/check-migration-safety.ts` to add
the pattern.

---

## Operator setup (one-time)

To get the most out of this flow:

1. **Enable GitHub mobile push for approvals.** GitHub Mobile →
   Settings → Notifications → enable "Required reviewer" so the
   approval ping reaches your phone within seconds.
2. **Confirm Supabase PITR is on for Live.** Dashboard → Database →
   Backups. PITR (point-in-time recovery) is the actual rollback
   path. Free tier has daily backups only (worst case = lose 24 h);
   Pro tier ($25/mo) has 7-day PITR. Recommended.
3. **Verify the `supabase-live` Environment is still gated.** Repo
   Settings → Environments → `supabase-live` → required reviewers
   must include you. This was the original setup; nothing in this
   plan changes it.

---

## Local debugging

```
pnpm --filter @sevapremi/db migration-safety
# → classifies every file under supabase/migrations/

pnpm --filter @sevapremi/db migration-safety supabase/migrations/20260512000010_foo.sql
# → classifies just the named file(s)
```

The script always exits 0. Read the console output for the per-file
verdict.

---

## See also

- [runbook.md §Database deploys](runbook.md#database-deploys-githubworkflowsdb-deployyml)
- `.claude/plans/db-gate-soft-relax.md` — the plan that introduced
  this flow.
- `.github/workflows/db-deploy.yml` — implementation.
- `.github/workflows/migration-safety.yml` — PR-time classifier.
- `packages/db/scripts/check-migration-safety.ts` — the linter
  itself, including the full pattern catalog.
