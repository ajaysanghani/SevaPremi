# Run Playwright smoke tests against the current Vercel preview

1. Get the Vercel preview URL for the current branch:

   ```
   gh pr checks --repo ajaysanghani/sevapremi 2>&1 | grep "Vercel" | grep -v "Comments" | grep -oP 'https://sevapremi-[^ ]+vercel\.app'
   ```

   If that returns nothing, use: `gh pr view --repo ajaysanghani/sevapremi --json url` to find the PR, then get the URL from the Vercel check.

2. Read `VERCEL_AUTOMATION_BYPASS_SECRET` from `apps/web/.env.local`. If the line is missing from that file, tell the user to add it:

   ```
   VERCEL_AUTOMATION_BYPASS_SECRET=<value from Vercel Project Settings → Deployment Protection>
   ```

3. Run the tests using the Bash tool:

   ```bash
   cd <repo-root>
   BASE_URL=<preview-url> VERCEL_AUTOMATION_BYPASS_SECRET=<secret> pnpm exec playwright test tests/e2e/ --reporter=list
   ```

4. Report which tests passed and which failed. If any failed, show the error message and the line in the test file.
