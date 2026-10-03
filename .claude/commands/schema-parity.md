Check that the Test and Live Supabase databases are in schema parity with the migrations in the repo.

$ARGUMENTS

Steps:

1. Run `pnpm --filter @sevapremi/db db:diff` which compares `information_schema` between the Test and Live databases.

2. If the command requires env vars (`SUPABASE_TEST_DB_URL`, `SUPABASE_LIVE_DB_URL`) that aren't set, report what's needed and how to set them:

   ```
   Missing: SUPABASE_TEST_DB_URL and/or SUPABASE_LIVE_DB_URL
   Set them in your .env file or export them in your shell:
     export SUPABASE_TEST_DB_URL="postgres://..."
     export SUPABASE_LIVE_DB_URL="postgres://..."
   ```

3. If divergence is found:
   - List every column or table that exists in Test but not Live (or vice versa)
   - For each divergence, show the migration file that introduced the change
   - Explain what the `db-deploy` workflow (`workflow_dispatch` with `env=live`) would do to fix it
   - Never suggest running `supabase db push --linked` from a laptop against live

4. If parity is confirmed: report the number of tables checked and confirm both envs are in sync.

Note: The db:diff script lives at `packages/db/scripts/check-schema-parity.ts`.
