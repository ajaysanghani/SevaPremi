Wrap up this coding session: summarise what was built, run final checks, and prepare a commit.

$ARGUMENTS

Steps:

1. **Status check** — run `git status --short` and `git diff --stat HEAD`.

2. **Quality gate** — run in sequence:
   - `pnpm format` (auto-fix formatting)
   - `pnpm lint` (report any errors; do not auto-fix lint violations)
   - `pnpm typecheck` (report any type errors)

3. **RLS check** — run `bash .github/scripts/check-rls-coverage.sh`.

4. **Governance check** — run `bash .github/scripts/check-governance.sh` using changed files vs `origin/main`.

5. **Session summary** — report:

```
## Session wrap-up — <date>

### Branch
<current branch>

### What was built
<bullet list of meaningful changes — what capability now exists that didn't before>

### Files changed
<git diff --stat output>

### Quality gate
- Format: ✅/❌
- Lint: ✅/❌ (N errors)
- Typecheck: ✅/❌ (N errors)
- RLS: ✅/❌
- Governance: ✅/❌

### Outstanding issues
<any lint/type errors that need fixing before PR>

### Recommended next session start
<one-line primer for the next session>
```

6. If all checks pass: propose a commit message following the convention `[P<phase>/<domain>] <verb>: <what>`. Ask before committing.

7. If checks fail: list specific files and errors that need fixing. Do not commit.
