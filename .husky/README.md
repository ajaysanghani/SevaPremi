# Git hooks

This directory is the source of truth for SevaPremi's git hooks (no `husky` npm package needed).

## Activate

Run once per clone:

```bash
git config core.hooksPath .husky
```

That's it — Git will now pick up `pre-push`, `post-checkout`, etc. from here instead of `.git/hooks/`.

## What's wired

- **`pre-push`** — runs the RLS coverage check (when migrations changed) + `pnpm typecheck`. Blocks the push if either fails. CLAUDE.md hard rule #1 (RLS-first) is enforced here so violations never reach CI.
- **`post-checkout`** — when a new worktree is created, copies `.env.local` files from the main checkout so the new worktree has Supabase + PostHog credentials immediately.

## Adding a hook

Drop a new executable script here (e.g. `.husky/pre-commit`). On Windows, file mode is virtual — Git treats `.husky/*` as executable. On Unix, run `chmod +x .husky/<name>` after creating.

## Why not the `husky` npm package?

This repo is solo-dev and shipped without `husky` until May 2026. Setting `core.hooksPath` accomplishes the same thing with zero new dependencies and zero `prepare` script churn.
