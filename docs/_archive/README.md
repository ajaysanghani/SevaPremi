# Archived docs (28 May 2026)

These docs were superseded when the 4-folder module structure (`foundations/`, `units/`, `community/`, `governance/`) landed. They are kept here for historical reference. **Do not start new work from these files.**

Plan that introduced the new structure: [`../../.claude/plans/i-want-to-reduce-quiet-token.md`](../../.claude/plans/i-want-to-reduce-quiet-token.md).

## Where the content moved

| Archived doc                                                                 | New home                                                                                   |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| [`data-model.md`](data-model.md)                                             | [`../db-v2/tables.md`](../db-v2/tables.md)                                                 |
| [`operating-process.md`](operating-process.md)                               | [`../runbook.md`](../runbook.md)                                                           |
| [`solo-playbook.md`](solo-playbook.md)                                       | [`../runbook.md`](../runbook.md)                                                           |
| [`testing-playwright-local.md`](testing-playwright-local.md)                 | [`../runbook.md`](../runbook.md)                                                           |
| [`db-gate-model.md`](db-gate-model.md)                                       | [`../runbook.md`](../runbook.md) appendix (planned)                                        |
| [`system-config.md`](system-config.md)                                       | [`../foundations/identity-roles.md`](../foundations/identity-roles.md) operator-tunables   |
| [`expert-review-posts-architecture.md`](expert-review-posts-architecture.md) | [`../community/problems-solutions-stories.md`](../community/problems-solutions-stories.md) |
| [`architecture-three-layer.md`](architecture-three-layer.md)                 | [`../architecture.md`](../architecture.md) (merge pending)                                 |
| [`backlog/backlog.md`](backlog/backlog.md)                                   | [`../pending-decisions.md`](../pending-decisions.md) (live items migrated)                 |
| [`backlog/super-admin-settings.md`](backlog/super-admin-settings.md)         | [`../governance/super-admin.md`](../governance/super-admin.md)                             |

## Gaps to close (post-archive follow-up)

These new homes don't yet contain the equivalent content from the archive. Worth a targeted session to merge:

- `architecture-three-layer.md` → `architecture.md` (three-layer model needs merging in)
- `db-gate-model.md` → `runbook.md` (migration safety appendix)
- `system-config.md` → `foundations/identity-roles.md` (operator-tunable values catalog)

Until merged, the archive copy is the source of truth for those topics.
