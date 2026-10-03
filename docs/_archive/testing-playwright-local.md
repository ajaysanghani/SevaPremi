# Running Playwright locally (Test data only)

> **Status:** Note / future task (25 May 2026). Not wired into a single
> command yet — captured here so it can be picked up when there's time.
> **Maintainer:** ajay@10xgrowth.com

## Why local-only

CI minutes are only spent when GitHub runs Playwright. The
`preview-quality.yml` workflow is `workflow_dispatch`-only on purpose,
so per-push browser tests cost nothing today. Running Playwright on
your own machine costs **zero CI minutes** — just laptop CPU — and is
faster for an agent loop (results in seconds, no runner spin-up).

## Test data only — the one rule that matters

The local dev server reads `apps/web/.env.local`, whose
`NEXT_PUBLIC_SUPABASE_URL` points at the **Test** DB
(`gjwjltwyiowqmaiothqo`). So as long as Playwright hits **localhost**,
it runs against Test data automatically.

A Vercel **preview** URL reads the **Live** DB (see
`reference_preview_reads_live_db`), so never point a local Playwright
run at a preview URL — Test-only seeds won't be there, and you'd be
reading production data. `playwright.config.ts` already defaults
`BASE_URL` to `http://localhost:3000`; leave it that way.

## The process (one smoke run)

1. **Install the chromium binary once** (one-time, ~150 MB):

   ```
   pnpm exec playwright install chromium
   ```

2. **Start the dev server** in its own terminal (reads Test DB):

   ```
   pnpm dev
   ```

   Wait for `Ready on http://localhost:3000`. Leave it running.

3. **Run the smoke suite, chromium only**, in a second terminal:

   ```
   pnpm exec playwright test tests/e2e/smoke.spec.ts --project=chromium
   ```

   - `smoke.spec.ts` = golden-path routes (home, `/problems`, `/help`,
     `/be-a-sevapremi` × en/hi + 404).
   - `--project=chromium` skips the `mobile-chrome` project, halving
     the run.
   - Locally `retries: 0` and `workers: undefined` (all cores) apply
     automatically because `CI` is unset.

4. **Read the result.** `reporter: 'list'` prints pass/fail per line.
   Failure screenshots and traces land in `test-results/`
   (`screenshot: 'only-on-failure'`, `trace: 'on-first-retry'`).

5. **Iterate.** Fix source → save → dev server hot-reloads → re-run
   step 3. No restart needed.

## Cost levers (cheap, not just free)

- **One browser during dev loops** — `--project=chromium` catches the
  large majority of regressions. Run the full matrix
  (`mobile-chrome` too) only before a release.
- **Smoke subset vs full suite** — `tests/e2e/smoke.spec.ts` is the
  fast inner loop; the rest of `tests/e2e/**` (axe, tag-hub,
  home-v3, login-next, etc.) is the pre-merge run.
- **`axe-core` is in-process** — a11y checks are a library call inside
  a Playwright test, not a separate service, so they're free too.

## Not done yet (pick up later)

To turn the two-terminal dance into one command and lock an agent loop
onto exactly this process:

- Add a `webServer` block to `playwright.config.ts` so Playwright
  auto-starts `pnpm dev` and waits for it (removes step 2).
- Add named scripts to root `package.json`:

  ```
  "test:e2e": "playwright test --project=chromium",
  "test:e2e:smoke": "playwright test tests/e2e/smoke.spec.ts --project=chromium"
  ```

- Add a guard in `playwright.config.ts` that refuses to run if
  `BASE_URL` isn't localhost — cheap insurance against accidentally
  running against the Live-backed preview.
