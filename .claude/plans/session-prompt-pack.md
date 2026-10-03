# Session prompt pack (Opus 5 era)

Reusable session starters, not tied to a phase. Copy one, fill the `<…>` slots, paste.
Phase-specific packs (`p4.1-session-prompts.md` and friends) stay valid as history —
but don't copy their _shape_ for new work. See "What changed" at the bottom.

**Model routing:** Opus 5 for anything with judgment in it (schema, RLS, planning,
review, debugging a live bug). Sonnet for mechanical ops where the thinking is already
done (dispatch a deploy, run parity, seed, apply a specified diff). The old "switch the
model before the first coding tool call" ritual is obsolete — it existed because the
default was too weak for schema work.

---

## The standing invariants block

Paste this into any build session. It is the part worth repeating verbatim every time:
these are the failure modes this repo has actually shipped, and a model reasoning _from_
them catches the next instance.

```text
INVARIANTS (violating any of these is a failed session, not a nit):
- RLS-first: a new table ships its policy + pgTAP negative tests in the same commit.
- Judge every policy by what a raw authenticated PostgREST call can do with the public
  anon key. "The app never sends that request" is not a security argument.
- WITH CHECK defaults to USING — a WITH CHECK that restates USING is a no-op. An UPDATE
  column guard needs a trigger; on INSERT, WITH CHECK does gate a column. Check both
  doors and tell me which one you checked.
- Never assume a policy scopes rows to the caller. Read the predicate. platform_roles is
  `user_id = auth.uid() OR is_super_admin()` — a super_admin reads every row.
- createAdminClient bypasses RLS. Every route using it needs an explicit gate from
  apps/web/lib/auth/roles.ts. Sitting under /admin is not a gate.
- Every DROP+CREATE migration re-asserts GRANT SELECT TO anon, authenticated.
- Never pair `export const revalidate` with a per-request cookie/auth read in the same
  route — DYNAMIC_SERVER_USAGE, only reproduces on the real host, took prod down once.
- Route Handlers under /api/ are reads only. Mutations are Server Actions.
- Seeds are idempotent; never reorder an existing seed array; profiles.id FKs to
  auth.users, so insert that row first.
- personas export on every route; loading.tsx + error.tsx per segment; no inline styles;
  lucide only; next/image only; no Framer Motion; tap targets ≥44px.
- Additive only unless the plan says otherwise. Never touch Live from this laptop.
```

---

## A — Build a slice (Opus 5)

```text
[P4.x/<unit>] <slice name>. Plan of record: .claude/plans/<file>.md — read it first,
plus CLAUDE.md hard rules and docs/foundations/<relevant>.md.
Branch: <create|continue> <branch-name>.

GOAL (what "done" means, not how):
<one paragraph — the user-visible outcome and the DB/route surface it touches>

You own the sequencing. Before writing code, give me:
  (a) the build order you chose and why that order,
  (b) DECISIONS-BACK: anything where two readings of the plan produce materially
      different work. Ask those together, once, up front. Don't ask one at a time, and
      don't ask what you can settle from the repo.
Then build the whole slice — migration + RLS + negative tests + admin route + public
route + happy path. Not a scaffold I have to finish.

<paste the standing invariants block>

BEFORE YOU SAY IT'S DONE — adversarial pass on your own work:
1. Name the 3 most likely ways this change is wrong or incomplete. Check each against
   the code and report what you found, including where the answer is "it's fine."
2. Name what you did NOT verify and why (signed-in flows aren't scriptable locally —
   say so rather than implying coverage you don't have).
3. Run the code-reviewer agent on the diff.

EVIDENCE, not assertion. Gates: pnpm lint && pnpm format (changed files only) &&
pnpm typecheck && pnpm --filter @sevapremi/web typecheck && affected vitest + db tests.
Paste real output. A 200 right after a push can still be old code — check rendered
content, not status.

Commit + push the branch, open ONE PR via /auto-pr. End with: what shipped, what's
unverified, what I need to decide next.
```

## B — Draft the plan (Opus 5)

Use this instead of hand-writing §1–§14 yourself. The model proposes; you settle only
the genuinely open calls.

```text
Draft a plan for <goal> as .claude/plans/p4.<next-free>-<slug>.md. Read CLAUDE.md,
docs/architecture.md, docs/pending-decisions.md, and <the relevant module doc> first.

Do NOT write implementation code this session.

The plan needs: the slice boundary (what's in, what's explicitly out), tables touched
and whether any of it crosses the DB v2 freeze (if so, the ADR comes first), the RLS
model incl. what a raw PostgREST caller could attempt, routes + personas, the test
surface, and the ship sequence with its human gates marked.

End with a FOUNDER DECISIONS section: every call where you had to choose and a
reasonable person could choose otherwise. State your recommendation and the tradeoff
for each — I'll answer them in one pass. Do not pad it with questions you can answer
from the repo; a short honest list beats a long hedging one.

Check docs/pending-decisions.md before proposing anything whose backend is parked there.
```

## C — Deploy / ops (Sonnet)

Split here, not on "the DB work got big" — this boundary exists because a human gates it.

```text
<P4.x> deploy session. Plan §<n>. Pre-req: I have merged PR #<n> to main.
Do not write feature code this session.

1. Dispatch db-deploy env=test. run_seeds=<true|false>; seeds to run: <list, or none>.
   Watch the run; on failure diagnose and stop.
2. Run /schema-parity and confirm Test matches migrations.
3. Then dispatch env=live with the same seed list and report the result.
4. Verify on Live via read-only checks: <the specific invariants for this slice>.
   Smoke www.sevapremi.com un-prefixed and print Location — the apex 307s to www and
   /en 307s to the bare path, so raw curl makes healthy prod look broken.
5. Wrap up with a status table and anything blocking the next PR.
```

## D — Debug a live bug (Opus 5)

```text
<symptom, verbatim — the error text or the wrong behaviour, plus where you saw it>
Reproduce it before theorising. If you can't reproduce it, say so and say what you'd
need — don't fix something you haven't seen fail.

Give me the causal chain, not the first plausible suspect: what actually produces this
symptom, and what rules out the other candidates. Then the smallest fix that addresses
the cause, plus the test that would have caught it.

If the trail goes cold, say where and what you'd try next. A dead end reported early is
worth more than a confident wrong answer.
```

---

## What changed from the phase packs

The `p4.1`-era prompts pre-decided every step in a numbered list. That shape was right
for a weaker default: it removed judgment from the model. It costs the founder's time on
decisions the model can now make correctly, and it suppresses the reasoning that's worth
paying for.

Three concrete shifts:

1. **Specify invariants and the acceptance proof, not the steps.** Own the "what" and
   the "must never," delegate the "how."
2. **Split sessions on human approval gates, not model capacity.** "I merged the PR" and
   "I confirmed the Live dispatch" are real boundaries. "The schema work is big" is not —
   the old A1 (schema) / A2 (seeds) split collapses into one session.
3. **Demand an adversarial self-pass and an explicit unverified list.** The most useful
   line in a wrap-up is the one admitting what wasn't checked.
