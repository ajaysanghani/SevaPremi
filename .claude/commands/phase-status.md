Show the current phase status: which plan is active, what's done, what's next, and any blockers.

Run the following steps and report a structured summary:

1. Read the current git branch: `git branch --show-current`
2. From the branch name, determine the active phase (e.g. `p1.7/onboarding` → Phase P1.7).
3. Find the matching plan file in `.claude/plans/` and read it.
4. Run `git log --oneline -20` to see recent commits.
5. Run `git status --short` to see uncommitted work.
6. Report:

```
## Phase status — <branch>

**Active phase:** <phase from branch>
**Plan file:** .claude/plans/<file>.md

### Done (this session)
<bullet list from recent commits>

### In progress
<bullet list from git status or plan file>

### Next up
<from plan file>

### Blockers
<any open questions or missing prerequisites>
```

If no plan file matches the branch, say so and list all available plans.
