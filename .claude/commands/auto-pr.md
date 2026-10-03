Run the adversarial code reviewer, then open a pull request if it passes.

$ARGUMENTS

Steps:

1. **Pre-flight checks** — confirm the branch is not `main` and has commits ahead of `origin/main`.

2. **Quality gate** — run in order (stop and report if any fail):
   - `pnpm format:check`
   - `pnpm typecheck`
   - `pnpm lint`
   - `bash .github/scripts/check-governance.sh`
   - `bash .github/scripts/check-banned-imports.sh`

3. **Adversarial review** — invoke the `code-reviewer` subagent with the full diff:

   ```bash
   git diff origin/main...HEAD
   ```

   Feed this diff to the code-reviewer agent. If it returns `❌ BLOCKED`, stop and list all violations. Do not open the PR.

4. **Collect PR metadata**:
   - Title: read the current plan file (`.claude/plans/`) and the branch name to infer the title. Format: `[P<N>/domain]: <description>`
   - Body: fill the PR template from `.github/PULL_REQUEST_TEMPLATE.md` using what you know from this session. Ask me to confirm the Screenshots, Personas, and RLS sections before submitting.

5. **Open the PR** using `gh pr create`:

   ```bash
   gh pr create \
     --title "<title>" \
     --body "<filled template>" \
     --base main
   ```

6. Report the PR URL.

**Safety**: never `git push --force`. If the push fails, diagnose and report — do not retry with force.
