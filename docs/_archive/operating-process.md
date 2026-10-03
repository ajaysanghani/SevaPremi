# SevaPremi — Solo-Dev Operating Process (locked)

The operating model for a **solo, non-reviewing builder** shipping ~20 large
modules. You cannot read diffs, so the automation _is_ the reviewer. This doc
defines the rhythm; [solo-playbook.md](solo-playbook.md) is its command-level
companion (what each slash command does and when to type it).

> **Status:** Locked 25 May 2026. Change only by editing this file.

---

## 1. Roles & the two gates

> **You own the _what_ and the two release gates. Claude owns the _how_ —
> including shipping to staging. The automation owns the review.**

Your attention is reserved for exactly **two human gates**. Everything between
them is autonomous, fenced by the rails in §3.

- **Gate A — Plan approval.** Before a module/phase starts, you approve its
  plan file in `.claude/plans/`. This is where you steer: cheap, high-leverage.
- **Gate B — Production release.** You approve the `staging → main` PR merge,
  and the Live DB deploy (human-gated in `db-deploy.yml` via the
  `supabase-live` Environment). Live is never autonomous.

| Branch    | Env         | Who merges       |
| --------- | ----------- | ---------------- |
| feature   | preview     | Claude (auto)    |
| `staging` | Test DB     | Claude (auto)    |
| `main`    | Live / prod | **You (Gate B)** |

---

## 2. Discipline → cadence → automation map

The whole system on one screen. Each discipline is run by existing tooling.

| Discipline       | Cadence            | What runs it (existing)                                                                  | Human action             |
| ---------------- | ------------------ | ---------------------------------------------------------------------------------------- | ------------------------ |
| **Planning**     | per-module         | plan file in `.claude/plans/` (next free P-slot); `/phase-status`                        | **Gate A: approve plan** |
| **Prompting**    | per-session        | kickoff prompt template (§6); `/loop` to chain slices unattended                         | start the session        |
| **Project mgmt** | daily + weekly     | `/phase-status`; memory files; `investor-narrative` (Fri auto)                           | read Fri diary           |
| **Engineering**  | per-PR             | one table+RLS+UI per PR (rule 7); Drizzle + migrations                                   | none                     |
| **UX**           | per-PR             | `preview_*` tools (Claude verifies in browser); persona / HelpAnchor / empty-state rules | none                     |
| **Testing**      | per-PR + pre-live  | Vitest (unit), `/smoke` (Playwright), axe; `/preview-quality` before release             | none                     |
| **Review**       | per-PR             | `code-reviewer` agent + `guardrails` CI (merge gate); `/ultrareview` on need             | none (auto)              |
| **CI/CD**        | per-push + release | `guardrails.yml`, `db-deploy.yml`, `schema-parity.yml`                                   | **Gate B: prod + Live**  |
| **Security**     | per-PR + weekly    | RLS-first + PII rules + secrets scan per PR; `weekly-audit.yml` (Mon)                    | triage Mon results       |

---

## 3. Why merging to staging unattended is safe

The rails already exist. If any is red, the chunk does **not** merge — it
waits for you.

- `pre-bash.js` hook blocks npm/yarn, force-push, **direct Live DB push**, and
  Vercel CLI. Claude cannot touch prod data or bypass pnpm.
- `guardrails.yml` (typecheck, lint, test, format, RLS policy, banned imports,
  docs-index, secrets/gitleaks) must be green to merge.
- `code-reviewer` agent enforces the 12 hard rules with file:line violations.
- `migration-safety.yml` classifies every migration; **destructive migrations
  never auto-deploy** — they fall to the manual `workflow_dispatch` path.
- `staging` writes only to the **Test DB**. Live is a separate, human-gated
  deploy.
- `stop-typecheck.js` + `stop-rls-on-migration.js` run at session end.

---

## 4. DAILY process (per working session)

The default loop. A `/loop` run repeats steps 1–5 until a gate is red or a
decision is needed.

1. `/phase-status` — confirm the active plan + the next unstarted slice.
2. Take the **next single slice**: one table + its RLS + its UI (rule 7).
3. Implement. Self-verify: typecheck, lint, and `preview_*` for any UI
   (golden path + one edge case + a screenshot as proof).
4. `/auto-pr` — runs the adversarial `code-reviewer`; opens the PR only if it
   passes. `guardrails` CI runs on push.
5. **If reviewer passes AND CI is green → merge to `staging`.** If red → fix
   and retry; if still blocked → leave the PR open and move on, or stop.
6. `/wrap-session` at end — final gates, commit, update memory (what shipped +
   what's next).

**Away from laptop:** `/loop "<kickoff prompt>"` chains slices back-to-back; it
stops cleanly at any red gate or escalation trigger (§8).

---

## 5. PRE-LIVE process (each Sun/Wed release to `main`)

Run against the `staging` preview before opening the `staging → main` PR:

- [ ] `/smoke` (Playwright) green on the staging preview URL.
- [ ] `/preview-quality` — axe a11y + Lighthouse LCP < 2.5s (India 4G).
- [ ] `/schema-parity` — Test ⊆ Live (no forgotten Live deploy).
- [ ] `/ultrareview` **if** the release touched RLS / payments / PII / auth /
      trust scoring (need-basis — your call or Claude's flag).
- [ ] `weekly-audit` last run green (no open critical CVE / Semgrep finding).
- [ ] **Gate B:** approve `staging → main` merge → `db-deploy.yml` auto-runs
      Test, then **approve Live** on the `supabase-live` Environment.
- [ ] Post-deploy: `/smoke` against the prod URL; confirm green.

---

## 6. Prompting playbook

Paste a **session kickoff prompt** to start an autonomous run:

> "Work module `<X>` from `.claude/plans/<plan>.md`. Take the next unstarted
> slice, implement one table + its RLS + its UI, self-review with the
> code-reviewer, and merge to staging if green. Then take the next slice. Stop
> and summarise if any gate is red or you hit a decision I need to make."

- Wrap it in `/loop "<that prompt>"` to chain slices while you're away.
- **Decide vs ask:** Claude decides within the approved plan; it asks only on
  the escalation triggers in §8.
- **Hard line:** Claude never touches `main` / Live without you (Gate B).

---

## 7. The 20-module slicing template (reuse 20×)

For each module:

1. **Discovery → plan file.** Claim the next free P-slot (phase-numbering
   rule). List the PR-sized slices up front. → **Gate A: you approve.**
2. **Schema check.** Confirm needed tables exist in the v2 freeze. If not,
   that's a rare **freeze-amendment decision** — escalate, never a silent
   migration.
3. **Slice list.** One table + its RLS + its UI per slice (rule 7).
4. **Execute** each slice via the DAILY loop → merged to staging.
5. **Module exit checklist** (all must hold before the prod release):
   `loading.tsx` / `error.tsx` per segment · exported `personas[]` ·
   `<HelpAnchor>` on novel terms · RLS negative tests · CTA
   `(persona × entity)` snapshot · SEO (canonical / JSON-LD / hreflang /
   sitemap) · axe pass · Lighthouse budget.
6. **Release** in the next Sun/Wed window (PRE-LIVE checklist + Gate B).

---

## 8. Escalation — when Claude stops and asks you

So unattended runs are predictable, Claude halts and summarises on any of:

- A red gate it can't fix in ~2 attempts.
- A **destructive migration** (drop/rename/type-narrow).
- A `pending-decisions.md` item with no default.
- Scope ambiguity — the plan doesn't cover the case.
- Anything touching **funds / PII / auth** it isn't sure about.
- A **schema freeze amendment** (a table the v2 freeze doesn't have).

---

## 9. Weekly process

The exact commands live in [solo-playbook.md](solo-playbook.md). In short:

- **Mon:** `/update-docs-index` · `/schema-parity` · `/help-anchors-missing`;
  review `weekly-audit.yml` (pnpm audit + Semgrep) — Claude opens fix PRs for
  anything actionable; then `anthropic-skills:consolidate-memory`.
- **Fri:** read the auto-generated investor diary (`docs/investor/diary/`).
- **Re-plan:** `/phase-status` across modules; adjust the active plan if
  reality diverged.
