# SevaPremi — Runbook

> Operational playbook for shipping code, deploying schema, seeding,
> and recovering from mistakes. The goal is **lean and hands-off**:
> everything that can be automated is, everything that's manual is
> documented step-by-step here.
>
> Audience: solo founder today, small team later.
> Last updated: 2026-04-26.

---

## Cheat sheet

| What                                     | Command                                                                  |
| ---------------------------------------- | ------------------------------------------------------------------------ |
| Start a session                          | `git checkout main && git pull && git checkout -b claude/<phase>-<slug>` |
| Lint + typecheck + format + test locally | `pnpm lint && pnpm typecheck && pnpm format:check && pnpm test`          |
| Run a Vitest suite only                  | `pnpm --filter @sevapremi/validators test`                               |
| Push branch (triggers Vercel preview)    | `git push -u origin <branch>`                                            |
| Open PR                                  | `gh pr create --base main --head <branch> --title "..." --body "..."`    |
| Deploy DB to Test (auto on merge)        | _nothing — happens via CI when migrations land on main_                  |
| Deploy DB to Live (manual)               | GitHub → Actions → "DB deploy" → Run workflow → env=live                 |
| Run seed against Test only               | `pnpm --filter @sevapremi/db seed:<name>`                                |
| Run seed against Live                    | Use workflow_dispatch with `run_seeds: true`                             |
| Stop a runaway local dev server          | `lsof -i :3000` then `kill -9 <PID>`                                     |
| Roll back production                     | Vercel dashboard → previous deployment → Promote to Production           |

---

## Repo + deploy topology

- **Canonical repo** — `ajaysanghani/sevapremi` (personal). Vercel
  deploys from here.
- **Org repo** — `SevaPremi/sevapremi` is **archived** until we hire.
  Do not push to it.
- **Vercel project** — one project, connected to the personal repo.
  Every branch push gets a unique preview URL. `main` deploys to
  production.
- **Supabase Test** — project ref `gjwjltwyiowqmaiothqo`. Linked as the
  default in local `.env.local`. Free to seed.
- **Supabase Live** — project ref `twdjiobfandbrvhshkwb`. Manual approval
  per deploy. Never edit schema via the dashboard.

---

## Daily flow (the only flow you should use)

```
1. Pull main:                 git pull --ff-only
2. Branch:                    git checkout -b claude/<phase>-<slug>
3. Code in a session.
4. Push:                      git push -u origin <branch>
   → Vercel auto-builds a preview at <unique>.vercel.app
5. Open PR:                   gh pr create --base main --head <branch> ...
   → Wait ~2 min for the preview comment from Vercel.
6. Smoke-test on the preview URL (golden path + edge cases).
7. Merge PR.
   → Vercel auto-deploys main to production.
   → If migrations changed, GitHub Action auto-deploys schema to Test.
8. Update release notes (Friday only — see "Release cadence" below).
```

There is **no other flow**. Don't push directly to main. Don't deploy
schema by hand. Don't `supabase link` from your laptop unless this
runbook tells you to.

---

## CI checks (.github/workflows/ci.yml)

Runs on every push and PR. Blocks merge if any step fails.

| Step                | Catches                                     |
| ------------------- | ------------------------------------------- |
| `pnpm format:check` | Prettier drift                              |
| `pnpm typecheck`    | TS errors across all packages               |
| `pnpm lint`         | ESLint errors (incl. jsx-a11y)              |
| `pnpm test`         | Vitest unit tests, HelpAnchor coverage rule |

Build verification is handled by **Vercel preview deploys** on every
PR (Vercel has the Supabase env vars; GitHub Actions doesn't). A
failing Vercel build shows as a red check on the same PR.

If CI fails, **fix the underlying issue** — don't bypass with
`--no-verify` or by skipping the action. The CI is the floor.

---

## Database deploys (.github/workflows/db-deploy.yml)

Manual only — `workflow_dispatch` for both Test and Live. Nothing
auto-runs on merge to `main`; schema drift between the repo and
Test/Live is instead caught by the scheduled `schema-parity.yml`.

### Test

1. GitHub → **Actions** → **DB deploy** → **Run workflow**.
2. Pick branch = `main`, set `env: test`.
3. Set `run_seeds: true` if you want seeds to run — the default bundle,
   or a single seed via the `seed` input.
4. Click **Run workflow**. Links to Supabase Test
   (`gjwjltwyiowqmaiothqo`), applies pending migrations, runs seeds,
   uploads the seed manifest as an Action artifact (30-day retention).

### Live (gated by human approval)

1. GitHub → **Actions** → **DB deploy** → **Run workflow**.
2. Pick branch = `main`, set `env: live`.
3. Set `run_seeds: true` if you want seeds to run; for a single seed,
   also set `seed` and `confirm: YES_<today YYYY-MM-DD>`.
4. Click **Run workflow**.
5. The job pauses on the `supabase-live` Environment, which requires a
   human reviewer. You get a GitHub notification (enable mobile push:
   GitHub Mobile → Settings → Notifications → "Required reviewer").
6. Open the run summary — it surfaces the migration safety verdict.
   Click **Approve**. The migration applies against Live. Manifest
   uploaded as artifact (90-day retention).

### Dispatching without the GitHub UI (Claude Code sessions, CLI-less hosts)

The Claude GitHub App has no Actions permission, so Claude Code sessions
cannot trigger `workflow_dispatch` through it. `scripts/dispatch-db-deploy.sh`
does the same dispatch over the REST API using a **fine-grained PAT**:

1. Create the PAT at <https://github.com/settings/personal-access-tokens/new>
   — resource: **only ajaysanghani/sevapremi**, repository permission
   **Actions: Read and write**, 1-year expiry.
2. For Claude Code cloud sessions: add it as environment variable
   `GH_DISPATCH_TOKEN` in the Claude Code **environment settings** (never
   commit it; never put it in `.claude/settings.json`).
3. `scripts/dispatch-db-deploy.sh test` / `scripts/dispatch-db-deploy.sh live`.

The `supabase-live` reviewer gate is unaffected — a live dispatch still
pauses for human approval; the PAT only replaces the "Run workflow" click.

The classifier runs on every PR via `migration-safety.yml` and posts
the verdict as a sticky comment, so you know the safety verdict before
you merge. [\_archive/db-gate-model.md](_archive/db-gate-model.md) describes an earlier
auto-dispatch-on-push design that was later replaced by pure manual
dispatch — kept for history only, not current behavior.

**Never** run `supabase db push --linked` against Live from your
laptop. The workflow is the only path so the audit trail is complete.

### Required GitHub setup (one-time)

Ask the GitHub admin (you) to set this up once:

**Secrets** (Settings → Secrets and variables → Actions → Secrets):

- `SUPABASE_ACCESS_TOKEN` — from <https://supabase.com/dashboard/account/tokens>
- `SUPABASE_TEST_DB_PASSWORD` — from Test project's Database settings
- `SUPABASE_TEST_DB_URL` — full `postgres://` URL for Test
- `SUPABASE_LIVE_DB_PASSWORD` — from Live project's Database settings
- `SUPABASE_LIVE_DB_URL` — full `postgres://` URL for Live

**Variables** (same screen, Variables tab):

- `SUPABASE_TEST_REF` = `gjwjltwyiowqmaiothqo`
- `SUPABASE_LIVE_REF` = `twdjiobfandbrvhshkwb`

**Environments** (Settings → Environments):

- Create `supabase-test` — no protection rules.
- Create `supabase-live` — add yourself (and any future co-owner) as
  required reviewer. Optionally restrict to `main` branch only.

---

## v2 schema-freeze cutover — hard-rule-7 waiver (Phase C)

> **Scoped waiver, founder-approved 22 May 2026 (decision D2).** CLAUDE.md hard
> rule 7 ("one table + its RLS + its UI per PR") is **waived only for the v2
> freeze cutover** — a clean-slate ~36-table coordinated migration that cannot
> land one-table-per-PR (cross-cluster FKs + backfills break in intermediate
> states). Bounds:
>
> - **Scope:** the Phase-C cutover only. Every post-cutover `[on-ship]` table
>   resumes HR7 — its own PR with RLS + negative tests.
> - **Review stays chunked:** the cutover is assembled + reviewed as per-cluster
>   commits on a `db-v2` branch, even though it **lands as one coordinated Test
>   deploy** (then Live via the gated `workflow_dispatch`).
> - **NOT waived:** hard rule 1 (RLS-first + negative tests for every table) and
>   hard rule 10 (column-level PII) hold for every table in the cutover.
> - **Source of truth:** `docs/db-v2/` (blueprint) + `db-v2/freeze-review.md`
>   (resolution log).

### Freeze exception — ADR 006 (05 Jun 2026)

> **Scoped waiver, founder-approved 05 Jun 2026.** `mission` was promoted to a
> first-class polymorphic peer of `action_circle`, requiring 8 IN-list CHECK
> widenings and a new `auth_can_see()` arm. This is non-destructive (superset
> only, no backfill). Ships in migration `20260605000001_p3_3_missions_adr006.sql`.
>
> - **Rationale + rollback procedure:** [ADR 006](../adr/006-missions-first-class-entity.md)
> - **Freeze-checklist entry:** [§4 Action Circles — Freeze exception note](db-v2/freeze-checklist.md)
> - **Scope:** strictly the single value `'mission'` reaching parity with `'action_circle'`.
>   Any further new polymorphic value still requires its own ADR.

---

## Seeding rules

All seed scripts are idempotent (`ON CONFLICT DO UPDATE` or
`DO NOTHING`). Running twice is safe.

| Surface | How to run                                                                     |
| ------- | ------------------------------------------------------------------------------ |
| Test    | The CI does it on merge. Or locally: `pnpm --filter @sevapremi/db seed:<name>` |
| Live    | Use the **DB deploy** workflow with `env: live` and `run_seeds: true`.         |

Each seed run writes a manifest to
`packages/db/src/seed/.executed/<seed>.<env>.<git-sha>.json` and a row
to the `seed_runs` audit table. **Commit the manifest** so the git
history records what was seeded when.

---

## Rollback playbook

### Code (production deploy is broken)

1. Vercel dashboard → **Deployments** tab.
2. Find the last green deployment.
3. Click **... → Promote to Production**.
4. Investigate the broken commit on a branch; ship a fix-forward PR.

Avoid `git revert + push --force` on `main` — Vercel rollback is
faster and doesn't pollute history.

### Schema (a migration broke Test or Live)

1. Write a **forward** migration that undoes the bad one
   (`ALTER TABLE ... DROP COLUMN ...`, etc.).
2. Apply it via the same workflow (Test auto, Live manual).
3. Never `supabase db reset` against Live. Never edit schema via the
   dashboard.

If the bad migration **partially applied** (some statements ran, some
didn't), Supabase's migration log can be repaired:

```bash
# Local, pointed at affected env:
supabase link --project-ref <ref>
supabase migration repair --status reverted <bad-version>
# Then write the forward fix and push as usual.
```

### Seed (bad data landed)

Seeds are idempotent; the next correct run overwrites bad rows. If
data needs targeted cleanup, write a **one-shot SQL migration** with
`UPDATE ... WHERE ...` or `DELETE ... WHERE ...` — don't hand-edit.

### Retracting a CSV-imported stakeholder batch

CSV ecosystem imports tag every row with `source='<batch-tag>'`
(e.g. `cleanliness-csv-v1` from P2.9). To retract the entire batch
in one shot — for example if Perplexity-sourced rows turn out to be
wrong in aggregate — write a one-shot migration:

```sql
delete from public.stakeholders
 where source = 'cleanliness-csv-v1';
```

This is safe because (a) `source` is indexed via a partial index,
(b) hand-curated P1.5 stakeholders carry `source IS NULL`, and
(c) `problem_stakeholders` rows referencing deleted stakeholders
cascade-delete via the FK `on delete cascade`. To retract without
losing the link history, instead set `verified=false` and let RLS
hide the rows from the public:

```sql
update public.stakeholders
   set verified = false, verified_by = null, verified_at = null
 where source = 'cleanliness-csv-v1';
```

---

## Multi-session orchestration

You can safely run multiple Claude / Codex sessions in parallel as
long as their **file scopes don't overlap**.

### Worktree pattern

```bash
# From the canonical repo root:
git worktree add ../SevaPremi-A -b claude/<phase>-<slugA> main
git worktree add ../SevaPremi-B -b codex/<phase>-<slugB> main

# Open Claude Code in ../SevaPremi-A
# Open Codex / second Claude Code in ../SevaPremi-B
# Each gets its own node_modules, its own branch.

# When done:
git worktree remove ../SevaPremi-A
```

### Lane assignments (the only safe pattern)

| Lane                          | Files                                                                                              | Model                                 |
| ----------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------- |
| **Schema** (Claude only)      | `packages/db/src/schema/**`, `supabase/migrations/**`, `packages/validators/**`                    | Sonnet 4.7 high (Opus for tricky RLS) |
| **UI** (Claude or Codex)      | `apps/web/app/[locale]/**` (excluding /help when content lane is active), `apps/web/components/**` | Sonnet 4.6 medium                     |
| **Content** (Codex preferred) | `packages/db/src/seed/**`, `packages/i18n/messages/**`, MDX                                        | Codex or Sonnet 4.6 medium            |
| **Tests** (either)            | `**/*.test.ts`, Playwright specs                                                                   | Sonnet 4.6 medium                     |

Hard rule: **only one agent touches a barrel file per session**
(`packages/db/src/schema/index.ts`, `packages/ui/src/index.ts`,
`packages/validators/src/index.ts`, `pnpm-lock.yaml`,
`package.json`).

### Conflict avoidance

- Each agent rebases on `origin/main` at the start of every commit.
- Migration timestamps: claim ranges upfront. e.g. Claude owns
  `20260427000010–...000019`, Codex owns `...000020–...000029`.
- Push branches early so the other agent's rebases pull in your
  changes incrementally.

---

## Release cadence

- **Per-merge** — every PR merge auto-deploys to production via
  Vercel. No human gate. CI is the gate.
- **Weekly note** — Friday afternoon, append a section to
  `docs/release/releasenotes.md` summarising what shipped that week.
- **Versioning** — bump the `vX.Y` heading in release notes whenever a
  meaningful milestone closes (typically every 2–4 weeks).

---

## Common gotchas

| Gotcha                                        | Fix                                                                                                            |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `pnpm dev` from Bash                          | Don't. Use the `preview_*` MCP tools.                                                                          |
| `supabase link` keeps switching context       | Re-link after every Live operation. The CI workflow is link-fresh per job, so prefer the workflow.             |
| `git push origin main` rejected               | Main is protected (or should be). Open a PR.                                                                   |
| `pnpm-lock.yaml` conflicts in PR              | Only one branch should add deps at a time. Resolve by rebasing the later branch and re-running `pnpm install`. |
| `vercel.json` lives at `apps/web/vercel.json` | Not at the repo root. Vercel project rootDirectory is `apps/web`.                                              |
| Tailwind class reorder churn in PR            | The Prettier `tailwindcss` plugin is active. Run `pnpm format` before staging to avoid noise.                  |
| Translation key missing → blank UI            | Check `packages/i18n/messages/{en,hi}.json`; missing keys throw at render-time in dev.                         |

---

## Auth & redirects

The "Site URL" + "Additional Redirect URLs" allow-list in the
Supabase project dashboard is the source of truth for where users
land after Google OAuth, magic-link sign-in, or password recovery.
If those values don't match the canonical domain (sevapremi.com),
users get bounced to whatever fallback the project has configured —
historically a stale Vercel preview URL. This was the welcome-page
bug fixed in P2.8.

### Source of truth

- **Supabase dashboard** → Authentication → URL Configuration
  - **Site URL**: `https://sevapremi.com`
  - **Additional Redirect URLs** (one per line, wildcards OK):
    ```
    https://sevapremi.com/auth/callback
    https://sevapremi.com/**
    https://sevapremi-web-*.vercel.app/auth/callback
    https://sevapremi-web-*.vercel.app/**
    http://localhost:3000/auth/callback
    http://localhost:3000/**
    ```
  - Same allow-list on **both** Test (`gjwjltwyiowqmaiothqo`) and
    Live (`twdjiobfandbrvhshkwb`) projects.

This is a manual dashboard change — there's no API/CLI path on the
normal deploy flow. If a new preview origin is added (e.g. a
custom Vercel domain), update the allow-list before merging the
change.

### How the code centralises this

All OAuth / magic-link / recovery redirects in
`apps/web/components/**` and `apps/web/app/**` go through:

```ts
import { buildAuthCallbackUrl } from '@/lib/auth/redirect';

await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: { redirectTo: buildAuthCallbackUrl() },
});

// With a same-origin "next" path (recovery, post-login destination)
await supabase.auth.resetPasswordForEmail(email, {
  redirectTo: buildAuthCallbackUrl({ next: '/reset-password?type=recovery' }),
});
```

The helper:

- Reads `NEXT_PUBLIC_APP_URL` first (set per Vercel environment so
  production always points at `https://sevapremi.com`).
- Falls back to `window.location.origin` only when the env var
  isn't set (dev / fresh preview where the value hasn't
  propagated).
- Drops `next` paths that aren't same-origin (open-redirect
  protection).

### Why we forbid raw `window.location.origin`

The ESLint rule in `apps/web/.eslintrc.json` blocks
`window.location.origin` everywhere except the helper file:

> Use buildAuthCallbackUrl() from @/lib/auth/redirect instead of
> window.location.origin for OAuth redirects.

If you legitimately need the current origin for something other
than OAuth (e.g. an analytics URL, copy-link UX), put it behind a
named helper in a similarly-excluded file, not inline.

### Adding a new auth-related redirect

1. Add or extend a function in `apps/web/lib/auth/redirect.ts`.
2. Import it where you'd otherwise have hand-rolled the URL.
3. Confirm the destination path is in the Supabase allow-list (or
   add it on both projects).
4. If the change affects production, bump `NEXT_PUBLIC_APP_URL` in
   the Vercel project's Production env to the canonical domain
   before merging.

### Verifying in production

1. Open an incognito window.
2. Visit `https://sevapremi.com/login`.
3. Trigger Google sign-in.
4. After Google, you should land on `https://sevapremi.com/...` —
   never on a `*.vercel.app` URL.

---

## When something feels off

1. Read this runbook first.
2. Check `docs/pending-decisions.md` — many open ADRs are documented
   there.
3. Check `docs/architecture.md` for system shape (three-layer model merged in).
4. If you still can't find the answer, ask in a Claude Code session
   with the relevant docs in context — the answer probably exists, you
   just need fresh eyes.
