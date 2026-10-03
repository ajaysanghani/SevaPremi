## Summary

<!-- One paragraph: what changed and why. Reference the plan file if one exists. -->

## Phase & domain

<!-- e.g. [P1.7/onboarding] or [P0/safety-net] — matches commit prefix convention -->

## Personas served

<!-- Which personas does this change affect? What are their new or changed CTAs? -->

| Persona | Before | After / New CTA |
| ------- | ------ | --------------- |
|         |        |                 |

## Screenshots

<!-- Required for every UI change. Before + After, mobile (360px) and desktop. -->
<!-- If no UI changes: write "No UI changes." -->

## RLS impact

<!-- Required for every schema change. -->
<!-- If no schema changes: write "No schema changes." -->

- [ ] New table(s): <!-- names -->
- [ ] RLS enabled: `ALTER TABLE x ENABLE ROW LEVEL SECURITY` added
- [ ] Policy added: <!-- what the policy does -->
- [ ] Negative test added: <!-- test file + what it asserts -->

## Observability

<!-- Required for every user-facing change. -->
<!-- If no user-facing changes: write "No new events." -->

| Event name  | Trigger | Required props                                                     |
| ----------- | ------- | ------------------------------------------------------------------ |
| `noun_verb` |         | `locale`, `entity_type`, `entity_id`, `stage`, `viewer_personas[]` |

- [ ] `audit_log` rows: <!-- what state transitions are recorded -->

## HelpAnchor changes

<!-- Required if you added or modified any novel platform terms in JSX. -->
<!-- If none: write "No novel terms added." -->

| Slug | Term displayed | Help article exists? |
| ---- | -------------- | -------------------- |
|      |                | yes / no / created   |

## i18n

<!-- Required if any user-facing strings were added or changed. -->
<!-- If none: write "No string changes." -->

- [ ] All new strings added to message catalogs (`packages/i18n/`)
- [ ] No hardcoded English in JSX (every visible string uses `t(key)`)

## Checklist

- [ ] `pnpm lint && pnpm format && pnpm typecheck` pass locally
- [ ] Loading.tsx + error.tsx exist for every new route segment
- [ ] Every new `page.tsx` exports `personas: Persona[]`
- [ ] No `<img>` tags (use `next/image`)
- [ ] No Framer Motion imports (use `tailwindcss-animate` or `motion-one`)
- [ ] No inline styles (Tailwind classes only)
- [ ] No direct LLM SDK imports outside `packages/ai`
- [ ] pnpm only — no npm or yarn commands in scripts
