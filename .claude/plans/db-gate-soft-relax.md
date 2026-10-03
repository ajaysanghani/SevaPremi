# DB-gate soft-relax — auto-dispatch Live, keep the human approval

> Status: ready to ship.
> Owner: Ajay.
> Drafted: 12 May 2026.
>
> **The human gate is preserved.** This plan reduces the _friction_ of
> the gate (no manual workflow_dispatch filing) without removing the
> required-reviewer approval on `supabase-live`. The phrase "Claude
> cannot bypass" still holds — automation submits, the human still
> approves.

---

## What this changes

Today, after a migration PR merges to `main`:

1. CI auto-deploys to Test.
2. You manually navigate to **Actions → DB deploy → Run workflow**,
   pick `env=live`, click run, then click approve on the gated job.

After this plan ships, the same sequence is:

1. CI auto-deploys to Test.
2. CI runs the **migration safety classifier**.
3. CI **auto-fires the `workflow_dispatch` event** for `env=live`. The
   dispatched run hits the `supabase-live` Environment and pauses on
   the required-reviewer gate.
4. You get a GitHub mobile push (one-time user setting). You see the
   classifier verdict in the run summary AND the PR comment. You
   click approve. Live applies.

Net change: you skip the "file the dispatch" step. The approval step
is unchanged.

For **destructive migrations** (matching the catalog below), the
auto-dispatch is skipped entirely — you still manually file the
dispatch the old way, as a conscious "yes, I want this." That keeps
the destructive path slow on purpose.

---

## Migration safety classifier

A pure TypeScript script at
`packages/db/scripts/check-migration-safety.ts` that classifies each
migration as `safe` or `destructive` by SQL pattern match (after
stripping comments).

### Destructive patterns (any one → `destructive`)

| Pattern                                                                       | Why                                    |
| ----------------------------------------------------------------------------- | -------------------------------------- |
| `DROP TABLE / COLUMN / INDEX / VIEW / TRIGGER / POLICY / FUNCTION / TYPE / …` | Data or contract loss                  |
| `ALTER TABLE … DROP …`                                                        | Same                                   |
| `ALTER COLUMN … TYPE …`                                                       | Full table rewrite, possible data loss |
| `ALTER COLUMN … SET NOT NULL`                                                 | Full scan; fails if any null exists    |
| `ALTER TABLE … RENAME` / `RENAME COLUMN` / `RENAME TO`                        | Breaks consumers that cache schema     |
| `TRUNCATE`                                                                    | Data loss                              |
| `DELETE FROM …` (top-level, not inside ON CONFLICT)                           | Bulk data removal                      |
| `UPDATE … SET …` (top-level)                                                  | Backfill — needs human attention       |
| `ALTER POLICY`                                                                | RLS weakening risk                     |
| `REVOKE`                                                                      | Access removal                         |
| `ALTER ROLE`                                                                  | Privilege change                       |

Comments (`-- …` and `/* … */`) are stripped before matching, so a
migration that documents "we used to DROP this" in a comment is not
flagged.

PII column safety is covered by the general DROP/ALTER patterns —
`DROP COLUMN aadhaar_last4` matches the drop rule. We do NOT flag
_references_ to PII columns (a CREATE POLICY using `aadhaar_last4`
in a `using` clause is safe).

### Safe patterns (everything else)

- `CREATE TABLE`
- `CREATE INDEX [CONCURRENTLY]`
- `CREATE OR REPLACE FUNCTION` / `CREATE OR REPLACE VIEW`
- `CREATE POLICY`
- `CREATE TRIGGER`
- `CREATE TYPE`
- `CREATE EXTENSION IF NOT EXISTS`
- `ALTER TABLE … ADD COLUMN … NULL`
- `ALTER TABLE … ADD CONSTRAINT … NOT VALID`
- `COMMENT ON`
- `INSERT … ON CONFLICT DO NOTHING / UPDATE` (idempotent seed)

Anything not matching a destructive pattern is treated as safe. This
biases toward false-positives on destructive (gated when it didn't
need to be) rather than false-negatives (auto-deploy when it should
have been gated).

### CLI

```
pnpm --filter @sevapremi/db migration-safety [files...]
```

- No args → scan all of `supabase/migrations/*.sql`
- Args → scan listed files (used by CI to scope to the diff)
- Writes verdict to stdout
- If `$GITHUB_OUTPUT` is set: writes `requires_human_gate=true|false`
- If `$GITHUB_STEP_SUMMARY` is set: writes a markdown summary
- Always exits 0 (classification is informational, never blocking)

---

## Workflow changes

### `.github/workflows/db-deploy.yml`

Add a `classify` job that runs first, used by:

- `deploy-test` — unchanged behaviour, just depends on `classify` for
  ordering and the step-summary side-effect.
- `auto-dispatch-live` — NEW. Runs on `push` to `main`. Calls
  `gh workflow run db-deploy.yml --ref main -f env=live` if and only
  if classifier verdict is "safe". Requires `actions: write`.
- `deploy-live` — unchanged. Still keyed off `workflow_dispatch + env=live`
  and `environment: supabase-live` (required reviewer enforced).
  Add a step that re-runs the classifier and prints the verdict in
  the run summary, so the approver sees the analysis before clicking.

### NEW `.github/workflows/migration-safety.yml`

PR-time comment workflow. Runs on `pull_request` when files under
`supabase/migrations/**` change. Classifies the diff and posts/updates
a comment on the PR with:

- Verdict (✅ safe → auto-deploy / ⚠️ destructive → manual dispatch).
- File-by-file findings.
- Link to `docs/db-gate-model.md`.

The PR comment is the **review aid**: the reviewer sees the verdict
before merging.

---

## Why this is safe

1. **The human gate remains.** Only the _dispatch trigger_ is automated;
   the approval click is still required. The `supabase-live` Environment
   still has you as required reviewer.
2. **Destructive migrations skip auto-dispatch.** Rename, type change,
   DROP — these still require manual `workflow_dispatch`. That's the
   "I meant to do this" friction that catches accidents.
3. **The classifier is conservative.** False positives (gating
   something that didn't need gating) are fine — you'll click approve
   anyway. False negatives (auto-dispatching destructive ops) are the
   only real risk and the catalog is biased toward catching them.
4. **PR-time visibility.** The PR comment surfaces the verdict during
   review, before merge. You can re-classify a borderline migration
   by adding comments to the SQL (since comments are stripped from
   the matcher) or restructuring it.

---

## What's NOT in this PR

- Pre-migration schema snapshots to a `migration-snapshots/` artifact.
  (Defer — Supabase PITR is the actual rollback path; snapshots
  would be redundant when PITR is on.)
- PITR enablement check. (You'll confirm in the Supabase dashboard
  separately; documented in `docs/db-gate-model.md`.)
- New `supabase-live-auto` GitHub Environment. Not needed — we keep
  ONE Environment with the required reviewer.

These can come in a follow-up if the simpler version isn't enough.

---

## File map

| File                                                 | Action |
| ---------------------------------------------------- | ------ |
| `packages/db/scripts/check-migration-safety.ts`      | NEW    |
| `packages/db/scripts/check-migration-safety.test.ts` | NEW    |
| `packages/db/package.json`                           | MODIFY |
| `.github/workflows/db-deploy.yml`                    | MODIFY |
| `.github/workflows/migration-safety.yml`             | NEW    |
| `docs/db-gate-model.md`                              | NEW    |
| `docs/INDEX.md`                                      | MODIFY |
| `docs/runbook.md`                                    | MODIFY |
| `.claude/plans/db-gate-soft-relax.md`                | NEW    |

---

## Acceptance

- `pnpm verify` green locally — including new vitest for the linter.
- Linter classifies all 25 existing migrations correctly (snapshot
  test):
  - `20260425000010_rename_closed_to_archived.sql` → `destructive`
    (rename).
  - All others → `safe`.
- `db-deploy.yml` parses cleanly (yamllint-equivalent — GitHub will
  show parse errors on the Actions tab if not).
- PR-comment workflow runs on this PR itself (which doesn't touch
  migrations, so the workflow correctly says "no migrations changed").
- `docs/INDEX.md` registers `db-gate-model.md`.

---

## What you do after merge

1. **Enable GitHub mobile push for approval requests.**
   GitHub Mobile → Settings → Notifications → enable "Required reviewer."
2. **Confirm Supabase PITR.** Dashboard → Database → Backups. If on
   Free tier (daily backup only), upgrade to Pro ($25/mo) for 7-day
   PITR. This is the actual rollback path for auto-deployed migrations.
3. **Watch the first auto-dispatch.** Merge a no-op `CREATE INDEX`
   migration; confirm the workflow auto-fires `workflow_dispatch`,
   pauses on the gate, and lets you approve from your phone.
