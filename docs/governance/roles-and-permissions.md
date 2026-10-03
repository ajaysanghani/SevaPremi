# Roles & Permissions

The authoritative map of **who can do what** on SevaPremi. Grounded in the enforced
v2 code — the `platform_roles` table, the `is_*()` SQL helpers, and the actual route
gates — not the aspirational model.

> If you only read one thing: **permission comes from two axes ANDed together —
> _ownership_ of the row and a granted _platform role_. Personas grant nothing.**

Last verified against code: **16 Jul 2026.** When a gate below changes, update this doc
in the same PR.

---

## 1. The two permission axes

Every "can I do X?" resolves from two independent axes. A feature's rule combines them:

1. **Ownership** — are you the `author_id` / owner of _this specific row_? Lets you act
   on your own content (edit your draft, manage your listing) without any granted role.
2. **Platform role** — a row in `public.platform_roles` (granted, audited, revocable).
   Lets you act _across_ content you don't own (moderate, verify, edit-any, administer a
   unit).

Most content rules are `owner OR <role>`. Example — editing a blueprint's sections
([`edit/actions.ts`](../../apps/web/app/[locale]/solution-blueprints/[slug]/edit/actions.ts)):
`isAuthor || isContentAdmin || isSuperAdmin`.

**Personas are not a permission axis.** `personas[]` on a profile (leader, expert,
innovator, influencer, sevapremi…) are self-declared and drive _which CTAs render_
(Smart Visibility, hard rule 11). They never gate an admin surface or a write.

---

## 2. Three layers, disambiguated

Do not conflate these — they answer different questions and live in different tables:

| Layer                         | Table                   | Question it answers                                 | Granted?               |
| ----------------------------- | ----------------------- | --------------------------------------------------- | ---------------------- |
| **Persona** (intent)          | `profiles.personas[]`   | What is this user _here to do_?                     | Self-declared, free    |
| **Authority badge** (trust)   | `authority_credentials` | Should we _believe / weight_ this user?             | Granted + audited      |
| **Platform role** (authority) | `platform_roles`        | What _admin / cross-content_ actions may they take? | Granted by super_admin |

This doc is about the **third** layer. For the first two, see
[foundations/identity-roles.md](../foundations/identity-roles.md).

Related role concepts that are **out of scope here** (each has its own doc):

- **Public role ladder** (Saathi → Mentor → Steward → Councils) — the progression
  _narrative_, not the access model: [governance/role-ladder.md](role-ladder.md).
- **Council seats** — term-bound governance seats: [governance/councils.md](councils.md).
- **Saathi 3-axis model** (Seasoning / Mandate / Function):
  [saathi-hierarchy.md](../saathi-hierarchy.md).
- **Stakeholder-membership roles** (`owner/admin/member/viewer` _within_ one org) and
  **Action-Circle roles** (SevaLeader) — scoped to a single entity, not platform-wide.

---

## 3. The platform-role catalog

Values are defined by
[`PlatformRoleEnum`](../../packages/validators/src/v2/c2-authority.ts) and the DB CHECK in
`20260528000001_v2_unit_admin_helpers.sql`. Each is checked by a `security definer` SQL
helper in `20260523000002_v2_c1_identity.sql` (mirrored by the TS helpers in
[`lib/auth/roles.ts`](../../apps/web/lib/auth/roles.ts)).

| Role                | SQL helper                                                               | Scope fields     | What it unlocks (summary)                                                                                                             |
| ------------------- | ------------------------------------------------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `super_admin`       | `is_super_admin()`                                                       | — (global)       | **Everything.** The _only_ role that can grant/revoke roles. Platform kill-switch. Bypasses every scope.                              |
| `content_admin`     | `is_content_admin()` / `is_editorial()`                                  | —                | Editorial: **edit / curate any content**, marketplace + blueprint admin, collections, payout review, taxonomy, members, stakeholders. |
| `verifier`          | `is_verifier()` / `is_verifier_for_category()`                           | `scope_category` | **Approve / reject** submitted blueprints (publish). Optionally limited to categories.                                                |
| `moderator`         | `can_moderate()`                                                         | —                | Moderation actions; stories + missions admin (with content_admin/super_admin).                                                        |
| `steward`           | (in `platform_roles`; cross-unit moderation per identity-roles contract) | —                | Cross-unit moderation. _Grant sparingly; verify current usage before relying on it._                                                  |
| `saathi_admin`      | `is_saathi_admin()` / `is_unit_admin('saathi')`                          | —                | `/admin/saathi/*` (applications, mentees). Legacy alias accepted by the saathi unit gate.                                             |
| `limits_admin`      | (rate-limit policy surfaces)                                             | —                | Rate-limit policy administration.                                                                                                     |
| `unit_admin_<slug>` | `is_unit_admin('<slug>')`                                                | per unit         | `/admin/<unit>` for exactly that unit. Slugs: `membership, milan, yatra, swavikas, kendra, saathi, mentor, sevashop`.                 |

**The editorial service account** (`e0000000-0000-0000-0000-000000000001`) is treated as
editorial by `is_editorial()` — it's the identity that _authors_ the seeded demo content
(problems, blueprints, stories). It is a **seed identity, not a grantable human role**;
never hand it to a person.

`is_content_admin()` = `content_admin` **or** `super_admin`.
`is_editorial()` = `content_admin` **or** `super_admin` **or** the editorial service account.
`is_verifier()` / `can_moderate()` likewise fold in `super_admin`.

---

## 4. Capability matrix

Rows = a feature/surface and its enforced gate. `✓` = allowed, `—` = not via that role.
`super_admin` is `✓` everywhere (omitted as a column; it subsumes all).

### Admin surfaces (`/admin/*`)

| Surface                                                                                | Gate (code)                                 | content_admin |    verifier     | moderator | unit*admin*&lt;slug&gt; |
| -------------------------------------------------------------------------------------- | ------------------------------------------- | :-----------: | :-------------: | :-------: | :---------------------: |
| `/admin/access` (grant roles)                                                          | `isSuperAdmin`                              |       —       |        —        |     —     |            —            |
| `/admin/settings` (kill-switch)                                                        | `super_admin` only                          |       —       |        —        |     —     |            —            |
| `/admin/verification-queue` (publish blueprints)                                       | `is_verifier`                               |       —       | ✓ (in category) |     —     |            —            |
| `/admin/marketplace`                                                                   | `isContentAdmin`                            |       ✓       |        —        |     —     |            —            |
| `/admin/blueprints` · `/blueprints/payouts` · `/blueprints/collections`                | `isContentAdmin`                            |       ✓       |        —        |     —     |            —            |
| `/admin/taxonomy` · `/admin/members` · `/admin/stakeholders` · `/admin/cocreation-hub` | `is_editorial`                              |       ✓       |        —        |     —     |            —            |
| `/admin/stories` · `/admin/missions`                                                   | `super_admin \| content_admin \| moderator` |       ✓       |        —        |     ✓     |            —            |
| `/admin/saathi/*`                                                                      | `canAccessAdminUnit('saathi')`              |       —       |        —        |     —     |       ✓ (saathi)        |
| `/admin/sahayog-bazaar`                                                                | `canAccessAdminUnit('sevashop')`            |       —       |        —        |     —     |      ✓ (sevashop)       |
| `/admin/formats`                                                                       | `canAccessAdminUnit(<unit>)`                |       —       |        —        |     —     |      ✓ (that unit)      |
| `/admin/inbox` · `/admin/social-draft`                                                 | `isContentAdmin`                            |       ✓       |        —        |     —     |            —            |

### Content actions (ownership × role)

| Action                                                     |  Owner (author)  |  content_admin  |  verifier  |   anyone signed-in   |
| ---------------------------------------------------------- | :--------------: | :-------------: | :--------: | :------------------: |
| Author a new blueprint (`/solution-blueprints/new`)        |        —         |        —        |     —      |          ✓           |
| Edit **own** blueprint **sections** (post-publish)         |        ✓         |        ✓        |     —†     |          —           |
| Edit **any** blueprint's sections                          |        —         |        ✓        |     —†     |          —           |
| Edit blueprint **core fields** (title/summary/methodology) | ✓ **draft only** | _no UI yet, §7_ |     —      |          —           |
| Curate "problems addressed" links                          |     ✓ (own)      |        ✓        |     —      |          —           |
| Submit blueprint for review (draft → in_review)            |        ✓         |        ✓        |     —      |          —           |
| **Verify / publish** (in_review → active)                  |        —         |        —        | ✓ (scoped) |          —           |
| Grant / revoke platform roles                              |        —         |        —        |     —      | — (super_admin only) |

`†` The `blueprint_sections` **RLS** also permits `verifier` and `moderator`, but the
**UI** gate only admits author/content_admin/super_admin — an inconsistency (§7).

---

## 5. The ownership / lifecycle axis

Blueprints (and most content) move through a workflow that changes _who can edit_:

```
draft ──(author submits)──▶ in_review ──(verifier approves)──▶ active   (public, "verified")
                                    └──(verifier rejects)────▶ rejected (author edits + resubmits)
```

- **`draft`** — the author can edit **everything** (core fields + sections). RLS:
  `solution_details_update_author` allows update only while `status='draft'`.
- **`in_review`** — effectively **read-only to the author**; a verifier/editorial acts.
- **`active`** — the public verified state. **Sections stay editable** by author/editorial
  (`blueprint_sections` has no state lock). **Core fields have no post-publish edit UI** —
  see §7.

The 30 seeded demo blueprints are all authored by the **editorial service account**, so the
only realistic way for a person to edit them is to hold **content_admin / super_admin**
(the edit-any path) — a normal member is not their author.

---

## 6. How to grant permissions (operational guide)

### 6.1 Bootstrap the first super_admin (one-time)

`/admin/access` is super*admin-only, so the \_first* super_admin cannot be granted through
the product — a chicken-and-egg. Insert it directly in the **Live SQL Editor** (never from a
laptop; the CLI-vs-dashboard rule permits the Supabase SQL Editor for this bootstrap):

```sql
insert into public.platform_roles (user_id, role, granted_by, granted_at)
select p.id, 'super_admin', p.id, now()
from public.profiles p
join auth.users u on u.id = p.id
where u.email = 'ajay@10xgrowth.com'
  and not exists (
    select 1 from public.platform_roles r
    where r.user_id = p.id and r.role = 'super_admin' and r.revoked_at is null
  );
```

_(As of 16 Jul 2026 this bootstrap is still pending on Live — confirm before relying on
`/admin/access`.)_

### 6.2 Everything else — via `/admin/access`

Once a super_admin exists, all grants flow through the role-manager UI
([`admin/access/actions.ts`](../../apps/web/app/[locale]/admin/access/actions.ts)):

- **super_admin only** can grant or revoke.
- Every grant/revoke writes an `audit_log` row (`role_grant` / `role_revoke`).
- **Anti-lockout**: you cannot revoke your own `super_admin`, nor the _last_ active one.
- **Scoping** is set at grant time: `scope_category` (verifiers by domain),
  `scope_locality_id`, `scope_language`.

### 6.3 Recommended grants

Grant the **narrowest** role that fits:

| Person / team                                                | Grant                         | Why                                                                      |
| ------------------------------------------------------------ | ----------------------------- | ------------------------------------------------------------------------ |
| Founder + one trusted backup                                 | `super_admin`                 | Only role that grants roles; keep to ≤ 2.                                |
| Editorial team (fix/curate any content, run the marketplace) | `content_admin`               | The "edit-any + publish" workhorse; unlocks editing the demo blueprints. |
| Domain reviewers (vet quality)                               | `verifier` + `scope_category` | Approve blueprints in their domain only; can't edit everything.          |
| A unit's operator (e.g. Sahayog Bazaar)                      | `unit_admin_<slug>`           | `/admin/<unit>` for that unit alone.                                     |
| Blueprint authors / contributors                             | **no grant**                  | Anyone signed in can author; drafts route through verification.          |

---

## 7. Known gaps & inconsistencies (16 Jul 2026)

Documented honestly so nobody relies on a guarantee that isn't there:

1. **`identity-roles.md` has drifted to v1** — it names the `moderator_roles` table and an
   `editorial` role that don't exist in v2 (replaced by `platform_roles` + `content_admin`).
   Treat _this_ doc as the source of truth for the v2 authority matrix; that one for the
   persona/badge concept.
2. **Blueprint section-editor: UI stricter than RLS** — RLS admits author + verifier +
   moderator + content_admin; the UI admits only author + content_admin/super_admin. Pick one
   intentionally.
3. **No blueprint core-field edit UI** — title/summary/tagline/methodology/cost are only set at
   authoring; the post-publish "Edit" button is disabled
   ([`AuthorActions.tsx`](../../apps/web/app/[locale]/solution-blueprints/[slug]/AuthorActions.tsx)).
   A published blueprint's core copy currently can't be fixed through the product.
4. **super_admin bootstrap pending on Live** (see §6.1).

---

## Cross-links

- [foundations/identity-roles.md](../foundations/identity-roles.md) — persona / badge / role
  concept (v1-named; see gap 2).
- [governance/role-ladder.md](role-ladder.md) — the public 7-tier progression.
- [governance/super-admin.md](super-admin.md) — the super-admin ops cockpit.
- [governance/councils.md](councils.md) — term-bound council seats.
- [`lib/auth/roles.ts`](../../apps/web/lib/auth/roles.ts) — the TS gate helpers.
- `20260523000002_v2_c1_identity.sql` — the SQL `is_*()` helpers + `platform_roles`.
