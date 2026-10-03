# SevaPremi Lite

The static, database-free version of [sevapremi.com](https://www.sevapremi.com): the Smart Human talk (EN / HI / MR / GU), Zero Mobile Phone for Kids, and the SevaPremi brand pages.

- Rules for contributors and agents: [CLAUDE.md](CLAUDE.md)
- Plan: [.claude/plans/lite-plan.md](.claude/plans/lite-plan.md)

## Run

```bash
pnpm install
pnpm build
node scripts/smoke.mjs http://localhost:3000
```

Env (all public, all optional): `NEXT_PUBLIC_SITE_URL` (defaults to `https://www.sevapremi.com`), `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`. See [.env.example](.env.example).

Contact: team@sevapremi.com
