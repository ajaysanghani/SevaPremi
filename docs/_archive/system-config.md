# System-Level Customizations

> **Last updated:** 25 May 2026 · **Maintainer:** ajay@10xgrowth.com

The single catalog of every value an operator can change **without a code
deploy**. If a behaviour should be tunable by the founder / super_admin rather
than hard-coded, it belongs here. Each entry names **where** the value lives,
**who** may change it, and **what** reads it.

There are three homes for configurable values:

| Home                | Shape                             | Editable by | Read by                     |
| ------------------- | --------------------------------- | ----------- | --------------------------- |
| `system_config`     | `key` → `value` (text)            | super_admin | server actions / engines    |
| `system_thresholds` | `key` → `value` (numeric)         | super_admin | scoring / engine thresholds |
| config **tables**   | rows (e.g. `persona_definitions`) | super_admin | pickers, builders, badges   |

Rule of thumb: a **discrete count or flag** → `system_config`; an **engine
threshold** → `system_thresholds`; a **list the UI enumerates** → a config
table.

---

## 1. Personas (`persona_definitions` table)

The individual (**SevaSaathi**) and organization (**SevaOrganization**) persona
catalog. Config-driven — adding a persona is an `INSERT`, not a migration.

- Table: `public.persona_definitions`
  (`slug`, `label`, `description`, `applies_to`, `help_slug`, `sort_order`,
  `is_active`, `is_default`).
- `applies_to` ∈ `{ individual, organization }`.
- RLS: public read; super_admin write.
- Validation: `profiles.personas[]` is validated against this table by the
  `validate_profile_personas()` trigger — only active `individual` slugs are
  allowed. `profiles.default_persona` must be one of the selected personas.

**Seeded individual personas:** `sevapremi` (default), `leader`, `expert`,
`influencer`, `innovator`, `donor`, `connector`.

**Seeded organization personas:** `ngo`, `club`, `academia`, `government`,
`funding_agency`.

To add a persona: insert a row with the right `applies_to` and `sort_order`,
add a help article for its `help_slug`, done. No deploy.

---

## 2. SevaSaathi level ladder (`system_config: saathi.levels`)

The ordered, **manually-granted** public level ladder.

- Key: `saathi.levels` → JSON array of slugs.
- Default: `["trainee","saathi","senior_saathi","mentor"]`.
- Granting is manual (editorial / saathi_admin); the level is **read-only** in
  the persona builder. (The hours-based seasoning ladder in
  [saathi-hierarchy.md](saathi-hierarchy.md) is a separate, internal concept.)

---

## 3. Affiliate-invite points (`system_config: invite.accept.points`)

Points awarded to a referrer when an affiliate-invited member completes
sign-up.

- Key: `invite.accept.points` → integer-as-text.
- Default: `10`.
- Read by the server-side affiliate attribution flow (Phase 4), which writes a
  single `points_ledger` row per referred profile (idempotent;
  `affiliate_referrals.status` → `rewarded`).

---

## 4. Other existing configurables (reference)

| Concern                | Home                  | Notes                                          |
| ---------------------- | --------------------- | ---------------------------------------------- |
| Rate limits per action | `rate_limit_policies` | window + max requests per action               |
| Stage SLAs             | `stage_slas`          | warn / escalate hours per problem_type × stage |
| Membership tiers       | `membership_tiers`    | price, interval, features                      |
| Engine thresholds      | `system_thresholds`   | numeric tunables for Trust / Matching engines  |

---

## Adding a new configurable

1. Pick the home (table above).
2. If it's a list the UI enumerates, prefer a config **table** so rows can be
   added without a deploy.
3. Ship RLS (public-read / super_admin-write) + a default seed row in the same
   migration.
4. **Add an entry here** in the same PR — this catalog is the index of record.
