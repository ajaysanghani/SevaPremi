# Day 1 Action List — Claude Products Leverage Plan

Generated: 2026-04-27

- [ ] Open Vercel dashboard → SevaPremi project → Settings → Environment Variables → add `NEXT_PUBLIC_POSTHOG_KEY` + `NEXT_PUBLIC_POSTHOG_HOST` for Production and Preview
- [ ] Create Claude.ai Project "SevaPremi Investor Prep" → paste full text of `docs/approach.md` + pilot locality list + five hardest investor objections answered
- [ ] Copy `.claude/agents/code-reviewer.md` to `.claude/agents/investor-narrative.md` → rewrite the system prompt for three-line shipped/why/evidence format
- [ ] Run `git log --since='1 week' --oneline` in terminal → paste output into the investor-narrative agent → judge whether the output is investor-grade before touching the cron
- [ ] Edit `.claude/plans/claude-products-leverage.md` Section 10 → strike the Vercel CLI install line → add: `5. Wire Claude Files API stub in packages/ai/src/stakeholder-intake.ts before first NGO onboarding`
