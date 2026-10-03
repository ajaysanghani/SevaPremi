Stress-test the Claude products leverage plan with extended thinking. Run in a fresh session on Opus 4.7.

I want you to stress-test a plan I made. Don't just agree with it.

## Read these files first

- CLAUDE.md
- .claude/plans/claude-products-leverage.md (the plan to stress-test)
- .claude/plans/p0-safety-net.md (current phase)
- docs/INDEX.md (what docs already exist)
- C:\Users\ajay\.claude\projects\C--Users-ajay-OneDrive-Desktop-Happy-Coder-SevaPremi\memory\MEMORY.md

## Context to internalise

I'm a solo founder. 2–3 hour daily coding window. Currently in P0 (safety net),
heading into P1.5 (stakeholders). Pre-revenue. Investor conversations starting
in the next 60 days. I deploy via git push to Vercel, Supabase for DB, pnpm only.

The leverage plan has ~20 items. I suspect it's too ambitious for a solo founder
and the priority order is wrong.

## Use extended thinking (ultrathink)

Before writing, think hard. Pressure-test every recommendation in the plan
against my real constraints. Find the second-order effects I missed.

## Your job — produce these 6 sections in order

1. **Top 3 items by ROI** — for each, give:
   - Setup time (hours)
   - Recurring time it saves (hours/week)
   - Risk if I skip it
   - First concrete step (one command or file edit)

2. **Drop list** — what to cut entirely from the plan, with one-sentence reason each.

3. **Defer list** — what's good but not now, with the trigger that says "do it."

4. **One thing I'm UNDER-estimating** — an item that looks easy but isn't.

5. **One thing I'm OVER-estimating** — an item that sounds high-leverage but isn't, for me, right now.

6. **One thing MISSING from the plan** — a Claude product / workflow I overlooked
   that would help a solo founder shipping a multilingual civic platform.

## Quality bar

- Challenge me. If you find yourself agreeing with everything, you're not thinking hard enough.
- Be specific: name exact files, exact commands, exact estimates.
- Don't restate what's in the plan. Add new signal only.
- ≤ 800 words total.

## Output format

Plain markdown. No emojis. No fluff intro. Start at section 1.

End your response with a 5-checkbox "Day 1 action list" — what I do tomorrow morning
in order. Each checkbox starts with a verb and names a file or command.

After producing the response, save the Day 1 action list to `.claude/plans/claude-products-day1.md`
so I can tick items off across sessions.
