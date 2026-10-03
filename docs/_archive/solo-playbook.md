# Solo Founder Playbook — Commands, Cadence & Ongoing Actions

Practical reference for Ajay. Open this when you're wondering what to do at the start of
a session, end of a week, or beginning of a month. Not a strategy doc — that's
`.claude/plans/claude-products-leverage.md`. This is the "what to actually do" list.

---

## Custom Slash Commands

All commands run inside a Claude Code session. Type `/command-name` at the prompt.

| Command                 | What it does                                                                                                                      | When to use                                                                   | Output                                                |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------- |
| `/phase-status`         | Reads current branch + plan file + recent commits + git status. Reports what's done, in progress, next, and blocked.              | Start of every session                                                        | Structured phase summary in chat                      |
| `/wrap-session`         | Runs `pnpm format`, `pnpm lint`, `pnpm typecheck`, RLS check, governance check. Proposes a commit message.                        | End of every session before committing                                        | Quality gate report + commit message                  |
| `/auto-pr`              | Runs quality gate, then invokes the `code-reviewer` agent adversarially against the full diff. Opens a PR only if it passes.      | When a feature is ready to ship                                               | PR URL (or blocked list of violations)                |
| `/rls-check`            | Runs `check-rls-coverage.sh` against all Supabase migrations. Lists tables missing `ENABLE ROW LEVEL SECURITY`.                   | After any migration, or monthly full audit                                    | Table-by-table pass/fail + exact SQL fix              |
| `/schema-parity`        | Runs `pnpm db:diff` to compare Test vs Live Supabase schema. Flags divergence.                                                    | After applying a migration to Test, before applying to Live                   | Divergence report or "in sync" confirmation           |
| `/help-anchors-missing` | Scans all `.tsx` files for novel platform terms (`Mission Circle`, `Solution Template`, etc.) used without `<HelpAnchor>`.        | After adding any new UI with platform vocabulary                              | Violation list grouped by file, with fix instructions |
| `/update-docs-index`    | Finds any `docs/*.md` files not listed in `docs/INDEX.md` and adds them.                                                          | After adding a new doc to `docs/`                                             | Diff of INDEX.md additions (asks before committing)   |
| `/deepthink-leverage`   | Stress-tests `.claude/plans/claude-products-leverage.md` with extended thinking. Finds ROI, drop list, defer list, missing items. | Quarterly review of the leverage plan, or before any major tooling investment | 6-section critique + Day 1 action list                |

### When the code-reviewer runs automatically

The `code-reviewer` agent is also invoked automatically by `/auto-pr` — you don't call it directly. It checks every changed file against CLAUDE.md's 12 hard rules and blocks the PR if any violation is found.

### The investor-narrative agent

Not a slash command — invoked as: `Use the investor-narrative agent for the past 7 days.`
Produces `docs/investor/diary/YYYY-WW.md`. Also runs automatically every Friday 17:00 IST
via `.github/workflows/investor-narrative.yml` once `ANTHROPIC_API_KEY` is set as a GitHub secret.

---

## Per-Session Cadence

Every Claude Code session, in order:

1. `/phase-status` — takes 30 seconds, grounds you before you type anything else.
2. Work (one table + its RLS + its UI per session, per CLAUDE.md rule 7).
3. `/wrap-session` before committing — catches format, lint, typecheck, RLS, governance in one step.
4. `/auto-pr` when the feature is ready — runs the adversarial reviewer and opens the PR.

Keep sessions small. A session that ships one table, its RLS, and its UI is a good session.

---

## Weekly Manual Actions

### Monday morning (15 min)

Run these in order in a Claude Code session:

```
/update-docs-index
/schema-parity
/help-anchors-missing
```

Then paste the outputs into the memory consolidation: `Use the anthropic-skills:consolidate-memory skill`.

These three cover: doc drift, DB drift, and hard-rule-12 drift — the three things that silently accumulate week over week.

### Friday evening (10 min review)

The investor diary auto-generates at 17:00 IST via GitHub Actions. After it runs:

1. Open `docs/investor/diary/YYYY-WW.md` — read the entry.
2. Edit for tone if needed (Haiku is accurate but sometimes dry).
3. If the entry is worth sharing: copy the three-line `Shipped / Why / Evidence` block into your investor email or Notion update.
4. Commit any edits: `git add docs/investor/diary/ && git commit -m "chore: edit diary YYYY-WW"`

If the Actions run failed (check GitHub → Actions tab), run it manually: `Use the investor-narrative agent for the past 7 days.`

---

## Monthly Manual Actions (1st of each month, 60 min)

### ADR sweep (20 min)

Open `docs/pending-decisions.md`. For every entry whose "revisit trigger" has been met:

1. Make the decision.
2. Move the entry to `docs/adr/NNN-title.md` with your rationale.
3. Run `/update-docs-index` to add it to the index.

### RLS full audit (5 min)

```
/rls-check
```

Even if you ran it after each migration, run it again. Catch anything that slipped through.

### Investor deck (30 min, once PostHog has 4+ weeks of data)

Use the `anthropic-skills:pptx` skill:

```
Use the pptx skill to build a one-page investor update from:
- PostHog event counts (paste from PostHog dashboard)
- audit_log highlights from docs/investor/diary/ this month
- roadmap phase status from /phase-status
```

Save to `docs/investor/YYYY-MM-update.pptx`.

### Leverage plan check (5 min)

Skim `.claude/plans/claude-products-leverage.md` Section 10. Strike anything done. Add anything new that came up. If the plan feels stale, run `/deepthink-leverage`.

---

## Quarterly Actions (first Monday of Jan, Apr, Jul, Oct)

| Action                                                  | How                                                                     |
| ------------------------------------------------------- | ----------------------------------------------------------------------- |
| Revise `.claude/plans/claude-products-leverage.md`      | Run `/deepthink-leverage`                                               |
| Run `/security-review`                                  | Only once first PII column (`aadhaar_*` or `pan_*`) is in a migration   |
| Review all open feature flags                           | Check PostHog flag inventory; kill any past their expiry date           |
| Refresh pilot locality list in memory                   | Update `project_pilot_localities.md` if any localities added or dropped |
| Review `docs/pending-decisions.md` for anything overdue | Move or close stale entries                                             |

---

## Event-Triggered Manual Actions

Things that happen because of something else happening — easy to forget without a trigger:

| Trigger                                      | Manual action                                                                     |
| -------------------------------------------- | --------------------------------------------------------------------------------- |
| New migration applied to Test DB             | Run `/schema-parity` before applying to Live                                      |
| New migration applied to Live DB             | Run `/rls-check` to confirm policy landed                                         |
| New `docs/*.md` file added                   | Run `/update-docs-index`                                                          |
| New platform term used in JSX                | Run `/help-anchors-missing` and add a `help_articles` row                         |
| Phase wraps (P1.5 done, P1.7 done, etc.)     | Update phase memory line + run `/wrap-session` with phase summary                 |
| New pilot locality added                     | Update `project_pilot_localities.md` memory file                                  |
| Pending-decision entry resolved              | Move to `docs/adr/NNN-*.md` + run `/update-docs-index`                            |
| Investor call booked                         | Open Claude.ai "SevaPremi Investor Prep" project; review last diary entry         |
| Authority badge granted/revoked in seed data | Note in `audit_log` + update memory in `/wrap-session`                            |
| `packages/ai/**` changed                     | Update model usage table in `.claude/plans/claude-products-leverage.md` Section 6 |

---

## Manual-Only Actions (cannot be automated)

These require human judgment. No tool does them for you.

### Investor preparation (before every call)

1. Open Claude.ai → Project "SevaPremi Investor Prep".
2. Read the last 2 diary entries in `docs/investor/diary/`.
3. Update the project with any new numbers or shipped milestones.
4. Ask: "What are the three hardest questions I'll face in this call, and what are the honest answers?"
5. Paste the investor's LinkedIn or any context you have, and ask for a one-paragraph summary of what they care about.

### Locality pilot outreach

When a new pilot locality is being activated:

1. Add it to `project_pilot_localities.md` memory.
2. Seed 3-5 real problems from that locality in `packages/db/src/seed/` (idempotent, with a `locality_slug`).
3. Update the investor diary that week with the locality name and why it was chosen.

### PostHog event review (once wired)

Weekly: open the PostHog dashboard. Look at:

- `problem_viewed` count by locale — signals which localities are active
- `mission_joined` count — signals whether the flow past problems is working
- Any unexpected 0-count events that should be firing

This cannot be automated because the insight is in the pattern, not the number. Flag anomalies in the next investor diary entry.

### Supabase Live deploys

Live DB migrations require a human to trigger `workflow_dispatch` on `.github/workflows/db-deploy.yml`
with `env=live`. Never run from a laptop. Always run Test first. See `docs/runbook.md` for the full procedure.

---

## Quick reference: what to run when things feel off

| Feeling                                                  | Command or action                      |
| -------------------------------------------------------- | -------------------------------------- |
| "I don't know where I am in the phase"                   | `/phase-status`                        |
| "Did I break RLS?"                                       | `/rls-check`                           |
| "Are Test and Live in sync?"                             | `/schema-parity`                       |
| "Is my code ready to PR?"                                | `/wrap-session` then `/auto-pr`        |
| "Did I miss any HelpAnchor wraps?"                       | `/help-anchors-missing`                |
| "Is my docs index up to date?"                           | `/update-docs-index`                   |
| "Is the leverage plan still right?"                      | `/deepthink-leverage`                  |
| "What did I ship this week for investors?"               | Check `docs/investor/diary/YYYY-WW.md` |
| "Is there an architectural decision I've been avoiding?" | Open `docs/pending-decisions.md`       |
