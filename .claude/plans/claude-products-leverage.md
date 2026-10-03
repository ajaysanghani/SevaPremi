# Claude Products Leverage Plan — SevaPremi

**Owner:** Ajay
**Created:** 2026-04-27
**Status:** Living document — revise quarterly
**Companion docs:** [CLAUDE.md](../../CLAUDE.md), [docs/runbook.md](../../docs/runbook.md), [docs/INDEX.md](../../docs/INDEX.md)

A solo-founder playbook for using the full Anthropic + Vercel ecosystem to ship SevaPremi faster without breaking the hard rules in CLAUDE.md.

---

## 1. Product matrix — what to use when

| Need                                  | Product                                              | When                                                         | Notes                                                                                   |
| ------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| File / repo changes                   | **Claude Code** (this)                               | Every code task                                              | Source of truth. Hooks + skills + sub-agents already wired.                             |
| Strategy, narrative, persona research | **Claude.ai Projects**                               | Investor deck copy, journey deep-dives, persona empathy maps | Keep one Project per persona; one for fundraising. No code.                             |
| Voice thinking                        | **Claude mobile (voice)**                            | Walks, commutes                                              | Capture nuggets → paste into a memory file or Notion.                                   |
| In-app AI features                    | **Claude API via `packages/ai`** + Vercel AI Gateway | Moderation, screening, pattern surfacing, translation review | Use `provider/model` strings through the gateway — do NOT hardcode `@ai-sdk/anthropic`. |
| PR reviews                            | **code-reviewer sub-agent**                          | Every PR                                                     | Vercel Agent dropped — paid beta, code-reviewer is enough until you hire.               |
| Browser verification                  | **Claude Preview tools** (`preview_*`)               | After every UI edit                                          | Per CLAUDE.md, never use Bash for `pnpm dev`.                                           |
| Investor / external docs              | **pptx, docx, pdf skills**                           | Board decks, MOUs, printable problem briefs                  | Pull metrics from PostHog + audit_log.                                                  |
| Living specs / roadmap                | **Notion MCP**                                       | Phase plan mirror only                                       | Stakeholder CRM dropped — defer until 10+ signed stakeholders.                          |
| Cron jobs                             | **scheduled-tasks MCP**                              | Doc audits, schema parity, memory consolidation              | Don't reinvent in app code.                                                             |
| Architectural sounding board          | **engineering:architecture** skill                   | Every decision in `docs/pending-decisions.md`                | Output goes to `docs/adr/NNN-*.md`.                                                     |

---

## 2. Cadence

### Per session (Claude Code)

1. Open with `/phase-status` — know where you are.
2. Branch + small PR (one-table + RLS + UI rule).
3. Pre-PR: `/ultrareview` (cloud) or `/auto-pr` (local code-reviewer agent → PR).
4. Wrap with `/wrap-session`.

### Daily

- One short autonomous `/loop` with a self-paced check ("scan for stale TODOs and undocumented help slugs"). Cache-friendly intervals: 1200s–1800s ticks.
- One voice session on Claude mobile while walking — paste insights into Notion or memory.

### Weekly (Mon 09:00 IST — automate via scheduled-tasks)

- `/consolidate-memory` — dedupe and prune the auto-memory.
- `/update-docs-index` — catch any unindexed `docs/*.md`.
- `/schema-parity` — Test vs Live drift check.
- `/help-anchors-missing` — find novel terms not yet wrapped.
- Notion sync: copy current phase status + blockers to the team page.

### Monthly (1st of month)

- Investor update PPTX (pptx skill, pulling counts from PostHog + Supabase).
- ADR sweep: convert resolved entries in `docs/pending-decisions.md` to `docs/adr/NNN-*.md`.
- `/rls-check` full audit across all Supabase migrations.

### Quarterly

- Revise this plan.
- Run `/security-review` against the full branch graph since last review.
- Refresh investor data room in Notion.

---

## 3. Reminder mechanisms — automated, not human discipline

The principle: **never rely on remembering**. Use hooks, cron, and the loop primitive.

### Hooks (settings.json)

| Trigger                                        | Behavior                                                     | Already?               |
| ---------------------------------------------- | ------------------------------------------------------------ | ---------------------- |
| SessionStart                                   | Print phase + branch + plan path                             | ✓ wired                |
| SessionStart                                   | Warn if `docs/INDEX.md` is older than the newest `docs/*.md` | TODO                   |
| Stop (after touching `docs/**`)                | Suggest `/update-docs-index`                                 | TODO                   |
| Stop (after touching `supabase/migrations/**`) | Remind to run `/rls-check` and `/schema-parity`              | TODO                   |
| Stop (after touching `apps/web/app/**/*.tsx`)  | Remind about persona declaration + HelpAnchor wraps          | TODO                   |
| PreToolUse on `git commit`                     | Verify PR body has the required CLAUDE.md sections           | TODO (template exists) |

Use the `update-config` skill to add these — that skill handles settings.json edits.

### Scheduled tasks (`scheduled-tasks` MCP)

| Cadence           | Job                                                           | Output                           |
| ----------------- | ------------------------------------------------------------- | -------------------------------- |
| Daily 09:00       | `/phase-status` snapshot → memory                             | Brief in chat next session       |
| Weekly Mon 09:00  | Memory + docs + schema audit chain                            | Slack-ready summary              |
| Weekly Fri 17:00  | Generate `git log --since="1 week"` summary + outstanding PRs | Investor diary entry             |
| Monthly 1st 08:00 | Investor PPTX from PostHog + audit_log                        | File in `docs/investor/YYYY-MM/` |
| Quarterly         | Revisit this plan + pending-decisions sweep                   | New plan revision                |

### In-session reminders (`ScheduleWakeup`)

For active work, use `ScheduleWakeup` with cache-friendly intervals:

- After a long Drizzle migration: 270s tick (stays in cache).
- After a Vercel deploy push: 1200s tick (genuine wait).
- Never pick exactly 300s — worst-of-both for prompt caching.

---

## 4. Custom skills to build (skill-creator)

These are SevaPremi-specific gaps. Use `anthropic-skills:skill-creator` to scaffold each.

| Skill                 | What it does                                                                                             | Priority |
| --------------------- | -------------------------------------------------------------------------------------------------------- | -------- |
| `/persona-coverage`   | For a route file, list declared `personas: Persona[]` + CTA Engine output. Catches hard-rule-11 misses.  | P1       |
| `/help-anchor-audit`  | Extends `/help-anchors-missing` to also detect drift: terms used vs slugs registered in `help_articles`. | P1       |
| `/i18n-coverage`      | Verify every message key is present in every locale catalog. Warns on EN-only strings.                   | P1       |
| `/rls-negative-tests` | Given a table, scaffold the failing-permission tests per persona.                                        | P2       |

---

## 5. Sub-agents to add

You already have `code-reviewer`, `Plan`, `Explore`, `general-purpose`, the Vercel agents. Build these next:

- **persona-reviewer** — adversarially checks every changed JSX file for: declared personas, CTA-engine usage, `<HelpAnchor>` wrap on novel terms, no hard-coded English. _Defer until P1.7 ships and 3+ persona-aware routes exist._
- **rls-auditor** — runs the negative-test list for any changed schema; reads from `pgtap` or TS test scaffolding.
- **investor-narrative** — given a `git log --since='1 week'` + recent `audit_log` rows, emits shipped / why-it-matters / evidence in three lines. Writes to `docs/investor/diary/YYYY-WW.md`. **Build first** — pairs with the Friday 17:00 IST cron.

_a11y-auditor dropped — duplicates the axe + Lighthouse run in `.github/workflows/preview-quality.yml`; double-review = alert fatigue._

---

## 6. AI inside the product — model + cost plan

All calls through `packages/ai` → Vercel AI Gateway (per Vercel knowledge update; don't hardcode provider SDKs).

| Use case                                | Model string                 | Cache? | Lands in                                  |
| --------------------------------------- | ---------------------------- | ------ | ----------------------------------------- |
| Solution Template spam/safety screening | `anthropic/claude-haiku-4-5` | ✓      | `ai_suggestions`                          |
| Comment moderation                      | `anthropic/claude-haiku-4-5` | ✓      | `ai_suggestions`                          |
| `*_i18n` translation review             | `anthropic/claude-haiku-4-5` | ✓      | `ai_suggestions` (not the table directly) |
| Trust-score explanation prose           | `anthropic/claude-opus-4-7`  | ✓      | UI tooltip                                |
| Pattern surfacing across retrospectives | `anthropic/claude-opus-4-7`  | ✓      | Editorial dashboard                       |
| OG / meta description generation        | `anthropic/claude-haiku-4-5` | ✓      | `posts.meta_description`                  |

Hard rule reminder: AI never writes to domain tables directly. Every output → `ai_suggestions` → human accept.

---

## 7. Design & UX leverage

- **Claude.ai Artifacts** — prototype shadcn variants before bringing to Code. Iterate on persona-specific empty-state coaching copy here.
- **Image analysis** — drop competitor screenshots, ask for accessibility critique against WCAG 2.1 AA (your hard rule 9). Surfaces issues before Lighthouse fails CI.
- **One fundraising Project on claude.ai** — keep deck, FAQ, financial model, objection-handling notes. Use as your investor-prep workspace.
- **Vercel `shadcn` skill** — already loaded. Use for component additions to keep the registry clean.

_Per-persona Claude.ai Projects (×5–7) dropped — days of curation each, decays fast. One fundraising Project is the only one that pays back pre-revenue._

---

## 8. Chat / community channels — **DEFERRED to P3+**

Removed from current planning. Revisit when stakeholder DMs become a real workflow (signed MOUs in 5+ orgs).

- Future option: Vercel Chat SDK (skill `vercel:chat-sdk`) covers Slack / Telegram / Teams / Discord / WhatsApp Business with one codebase.
- For in-app comments (P1.6a), keep it simple per CLAUDE.md — don't reach for chat infra.

---

## 9. Investor artifacts pipeline

| Artifact                                      | Tool                     | Source data                                                      | Cadence            |
| --------------------------------------------- | ------------------------ | ---------------------------------------------------------------- | ------------------ |
| Quarterly board deck                          | pptx skill               | PostHog event counts + audit_log highlights + outcome quantities | Quarterly          |
| Weekly investor diary                         | investor-narrative agent | `git log --since='1 week'` + `audit_log`                         | Friday 17:00 IST   |
| Stakeholder MOU                               | docx skill               | `stakeholders` table                                             | On request         |
| Printable problem brief (for ground meetings) | pdf skill                | `problems` + `problem_obstacles` + verifications                 | Per locality visit |
| Press one-pager                               | docx skill               | Latest success_story + quantified impact                         | Per story          |

_Notion data room index dropped from this pipeline — defer until first investor asks for one. Phase plans + ADRs already live in repo._

---

## 10. Things to set up this week — re-prioritised 2026-04-27 after deep-think

In ROI order. Stop after #5 unless you have time left over.

1. **Wire PostHog env vars** in Vercel → Settings → Environment Variables: `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` (Production + Preview). 20 min. Unblocks every metric-bearing artifact for the next 60 days.
2. **Spawn `investor-narrative` sub-agent** — clone `.claude/agents/code-reviewer.md` to `.claude/agents/investor-narrative.md`; rewrite the prompt for weekly shipped/why/evidence three-liner. 30 min.
3. **Add Friday 17:00 IST scheduled task** that runs `git log --since='1 week' --oneline` piped to `investor-narrative`, writing `docs/investor/diary/YYYY-WW.md`. 60 min. Compounds 8 dated entries before first investor call.
4. **Add ONE Stop hook**: `supabase/migrations/**` changed → run `.github/scripts/check-rls-coverage.sh`. Use the `update-config` skill. 45 min. Catches RLS gaps before CI.
5. **Install Vercel CLI** — `npm i -g vercel` (global only; allowed exception to the pnpm rule). Unlocks `vercel env pull`, `vercel logs`. 5 min.
6. ~~Add four hooks~~ — collapsed to ONE (item #4); the other three are nags, not blockers. Add later as specific CI misses force them.
7. ~~Build `/persona-coverage` as first skill~~ — deferred until first CI red on missing personas export. AST parsing of TSX is harder than the existing grep-based skills.
8. ~~Spawn persona-reviewer sub-agent~~ — deferred until P1.7 ships and 3+ persona-aware routes exist.

---

## 11. Anti-patterns to avoid

- ❌ Using Supabase MCP for SevaPremi (it's bound to another org per memory).
- ❌ Using Claude in Chrome MCP for verification (use `preview_*` tools).
- ❌ Deploying via Vercel CLI (deploy via `git push` per memory — CLI is for read-only operations).
- ❌ Calling Anthropic SDK from `apps/web` (must go through `packages/ai`).
- ❌ `npm install` for project deps (pnpm only). The Vercel CLI install above is the single allowed exception (global tool, not a project dep).
- ❌ Writing to `MEMORY.md` directly — it's an index. Memory content goes in individual `*.md` files.
- ❌ `/loop` for one-off tasks — only for genuinely recurring work.

---

## 12. Documentation update reminders — the specific list

**Trigger → action**, sorted by frequency:

| Trigger                                         | Action                                                    | Mechanism                      |
| ----------------------------------------------- | --------------------------------------------------------- | ------------------------------ |
| Touched `docs/**`                               | `/update-docs-index`                                      | Stop hook                      |
| Touched `supabase/migrations/**`                | `/rls-check` + `/schema-parity`                           | Stop hook                      |
| Added a new platform term in JSX                | `/help-anchors-missing` then add to `help_articles`       | Stop hook on `*.tsx`           |
| Resolved a `docs/pending-decisions.md` entry    | Move to `docs/adr/NNN-*.md` with rationale                | Monthly cron                   |
| Shipped a phase                                 | Update memory's phase plan line + add a `[PX DONE]` entry | `/wrap-session`                |
| Touched `packages/ai/**`                        | Update model usage table in this doc                      | Stop hook                      |
| Added a feature flag                            | Add to flag inventory with owner + expiry                 | PR template (already enforced) |
| Onboarded a new pilot locality                  | Update `project_pilot_localities` memory                  | Voice-capture during travel    |
| Granted/revoked an authority badge in seed data | Note in audit_log + memory                                | `/wrap-session`                |

---

## 13. Revisit triggers for this plan

Re-read and revise this plan when:

- A phase wraps (P1.5, P1.7, P2.0, …).
- Anthropic releases a new product (Vercel knowledge-update skill catches some; check claude.ai/news monthly).
- You hire your first engineer (workflow needs to flip from solo-optimized to handoff-friendly).
- A hard rule in CLAUDE.md changes — the cadence here may need to flex.

---

## 14. Revision history

### 2026-04-27 — deep-think pass

**Dropped (8 items):**

- Vercel Agent (paid beta; code-reviewer covers it)
- Notion stakeholder CRM (zero signed stakeholders)
- `/persona-cta-snapshot` skill (no production CTAs to regression-test)
- `/og-audit` skill (pre-traffic; Lighthouse CI covers)
- `/stage-stalled-report` skill (depends on `problem_stage_transitions` data not landing until P3.5)
- `/seed-manifest-check` skill (two-line grep, not skill-worthy)
- `a11y-auditor` sub-agent (duplicates `preview-quality.yml`)
- Per-persona Claude.ai Projects ×5–7 (decays fast; one fundraising Project replaces)

**Deferred (with triggers):**

- `/persona-coverage`, `/help-anchor-audit`, `/i18n-coverage` skills — defer until first CI red on one of these reasons.
- `persona-reviewer` sub-agent — defer until P1.7 ships and 3+ persona-aware routes exist.
- Quarterly `/security-review` — defer until first PII column lands (`pgsodium` enabled).
- Vercel Chat SDK — defer until 5+ signed MOUs need stakeholder DMs.

**Added (missing from original):**

- **Locality Pulse autonomous worker** — nightly Claude Agent SDK + Anthropic Message Batches API job, scopes pilot localities, writes inferred problems to `ai_suggestions`. Plan: `.claude/plans/p1.8-locality-pulse.md`. Solves cold-start, demoable to investors, ~$5/month. Highest-leverage Anthropic-product use missing from the original plan.

**Open follow-ups (raised, not yet planned):**

- Hard Rule 12 / `<HelpAnchor>` enforcement is live but `help_articles` is empty — every anchor click 404s. Decide between (a) AI-draft 30 articles via Haiku 4.5 batch + editorial review, then turn enforcement to error; or (b) graceful "draft — coming soon" fallback in `<HelpAnchor>`. Track in `docs/pending-decisions.md`.
- `PreToolUse on git commit` hook in original Section 3 cannot fire as written — PR body isn't available at `git commit` time, only at `gh pr create`. Removed from priorities; reframe at `gh pr create` lifecycle if revived later.
