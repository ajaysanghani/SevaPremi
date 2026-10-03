# P0: Safety Net

**Branch:** `p0/safety-net`
**PR title:** `P0: safety net`
**Status:** In progress

## Goal

Install a self-policing pipeline so the solo founder (non-coder) can trust
auto-generated PRs without reading every diff. Six layers, each catching a
different failure class.

## Deliverables

| #   | File                                           | What it catches                                                                                                                                                                        |
| --- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `.github/workflows/guardrails.yml`             | Type errors, lint, tests, schema drift, hardcoded English, missing HelpAnchor, missing personas export, missing loading/error.tsx, banned SDK imports, secrets, dependency vulns, SAST |
| 2   | `.github/workflows/preview-quality.yml`        | Playwright smoke, axe a11y, Lighthouse LCP (India 4G), screenshot artifacts                                                                                                            |
| 3   | `.claude/agents/code-reviewer.md`              | Adversarial review of every PR against CLAUDE.md's 12 hard rules                                                                                                                       |
| 4   | `.claude/settings.json` (local, not committed) | Blocks npm/yarn/force-push/live-DB-push at tool call time; lint --fix on every edit; typecheck on stop; phase context injected on every prompt                                         |
| 5   | `.claude/commands/*.md`                        | Six slash commands: phase-status, rls-check, help-anchors-missing, wrap-session, auto-pr, schema-parity                                                                                |
| 6   | `.github/PULL_REQUEST_TEMPLATE.md`             | Forces screenshots, RLS section, observability events, HelpAnchor changes, persona coverage on every PR                                                                                |

## Supporting files

- `.github/scripts/check-governance.sh` — personas + loading/error.tsx + HelpAnchor check on changed files
- `.github/scripts/check-rls-coverage.sh` — SQL migration RLS coverage check
- `.github/scripts/check-banned-imports.sh` — blocks direct `anthropic` SDK imports outside `packages/ai`
- `.github/scripts/check-hardcoded-english.sh` — detects JSX text content without i18n wrapper
- `.claude/hooks/pre-bash.js` — PreToolUse blocker
- `.claude/hooks/post-edit.js` — PostToolUse lint runner
- `.claude/hooks/stop-typecheck.js` — Stop hook typecheck
- `.claude/hooks/prompt-inject.js` — UserPromptSubmit phase injector
- `.claude/settings.example.json` — committed reference for hook config
- `playwright.config.ts` — Playwright base config
- `tests/e2e/smoke.spec.ts` — route smoke tests
- `tests/e2e/axe.spec.ts` — axe a11y tests
- `.lighthouserc.json` — Lighthouse CI budget (LCP < 2.5s on India 4G)

## Constraints

- pnpm only throughout
- No live DB touches
- `.claude/settings.json` stays gitignored; local update + example file committed
- Hooks on changed files only for expensive governance checks (not full-repo scans)
