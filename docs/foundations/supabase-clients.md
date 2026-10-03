# Supabase server clients — `createClient` vs `createAdminClient`

## Purpose

`apps/web/lib/supabase/server.ts` exports three server-side Supabase factories. Picking the wrong one is a security decision, not a style one — the service-role client bypasses RLS, so a misused `createAdminClient()` on a publicly-reachable path is a write hole. This page is the decision rule.

## The three clients

| Factory                | Key          | Cookies       | Effective DB role                                                   | Use for                                                                                                                        |
| ---------------------- | ------------ | ------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `createClient()`       | anon         | **forwarded** | `authenticated` (signed-in) / `anon` (signed-out) — **RLS applies** | The default. Any read/write that should run as the viewer.                                                                     |
| `createPublicClient()` | anon         | none          | `anon` — **RLS applies**                                            | Cookie-free public reads that must stay ISR-cacheable (no per-request cookie).                                                 |
| `createAdminClient()`  | service_role | **forwarded** | **depends on cookies — see below**                                  | Writes to service-role-only tables (`audit_log`, `webhook_events`, `wallets`, …) and storage, _after_ an explicit authz check. |

## The `createAdminClient` footgun — it is not always privileged

`createAdminClient()` is built with the `service_role` key **but forwards the viewer's auth cookies**. `@supabase/ssr` resolves the PostgREST `Authorization` bearer **per request** from the session, falling back to the client key only when there is no session:

- **Signed-in request** → bearer = the user's JWT → role `authenticated` → **RLS applies**, exactly like `createClient()`. The service key is _effectively unused_. `BYPASSRLS` does **not** kick in.
- **Cookie-less request** (webhook, cron, a signed-out visitor, a raw server-to-server call) → bearer = the `service_role` key → role `service_role` → **`BYPASSRLS`, full table privileges**.

So the privileged behaviour of `createAdminClient()` exists **only on the cookie-less surface**. This is the intended trust model (documented in migration `20260716000002_p4_10_service_role_grants.sql`), but it has two sharp consequences:

1. **Security:** every cookie-less code path that reaches a `createAdminClient()` write runs with `BYPASSRLS`. RLS will _not_ save you there — the code must do its own authorization before writing.
2. **Correctness:** a write to a table that only `service_role` can touch (e.g. `audit_log`, which has **no** `INSERT` policy) **silently fails RLS when the caller is signed in**, because the client is acting as `authenticated`, not `service_role`. Most such writes are fire-and-forget (`void admin.from(...).insert(...)`), so the failure is invisible. If you need an audit/telemetry row to land regardless of who calls, write it through a `SECURITY DEFINER` RPC, not a raw `createAdminClient()` insert. (Tracked as a follow-up — see Open questions.)

## Which client do I use?

```
Is the query a public read that must stay ISR-cacheable?
  └─ yes → createPublicClient()

Does the write/read need to run as the viewer (owner/RLS-scoped)?
  └─ yes → createClient()          ← the default; prefer this

Does the write target a service-role-only table/bucket
(audit_log, webhook_events, wallets, transactions, subscriptions,
 ai_suggestions, ai_interactions, storage admin ops)?
  └─ yes → createAdminClient(), BUT only after an explicit authz gate
           (see the cookie-less checklist below)
```

Rule of thumb: **domain writes go through `createClient()` so RLS is the gate; `createAdminClient()` is reserved for the handful of service-role-only side-tables, and only after you have separately proven the caller is allowed.** This is the pattern every action file already follows (e.g. `lib/taxonomy/actions.ts`, `dashboard/facet-actions.ts`: user-client for the domain row, admin-client only for the `audit_log` row).

## Cookie-less endpoint checklist

If a `createAdminClient()` write can be reached **without a session cookie**, it runs with `BYPASSRLS`. Middleware only gates `/[locale]/admin/*` page/action paths — it does **not** cover `/api/*`, `/auth/*`, public pages, or public server actions (those are excluded from the matcher). So every cookie-less write must carry its own gate. Acceptable gates:

- **A verified signature** — HMAC of the body/params against a shared secret (Razorpay webhook + browser `verifyPayment` handlers). Reject a missing/empty secret; compare constant-time.
- **A signed / high-entropy capability token** — e.g. the `unsubscribe_token` on `locality_digest_subscribers` (opaque, unguessable, unique).
- **A successful auth exchange** — `auth/callback` only writes after `exchangeCodeForSession()` succeeds and re-reads `getUser()`.
- **Idempotent + bounded writes** — at most one row per external entity (`check-mission-stall` inserts ≤1 `ai_suggestions` row per mission), so replay/flood can't accumulate.
- **A rate limit / anti-abuse control** — required for any _unbounded_ unauthenticated insert (public subscribe, referral-click logging). Zod shape-validation is **not** a rate limit.

If none of these apply, the endpoint should require a session (`getUser()` → bail) or move the write behind a `SECURITY DEFINER` RPC with its own checks.

## Reachability reference

Middleware (`apps/web/middleware.ts`) matcher **excludes** `api`, `auth`, `_next`, `_vercel`, and asset routes, and redirects anon users away from `/[locale]/admin/*`. Therefore the cookie-less-reachable `createAdminClient` surface is:

- `app/api/razorpay/webhook/route.ts` — HMAC-gated ✅
- `app/[locale]/solution-blueprints/[slug]/checkout-actions.ts` → `verifyBlueprintPayment` — HMAC-gated ✅
- `app/[locale]/sahayog-bazaar/cart/actions.ts` → `verifyPayment` — HMAC-gated ✅
- `app/auth/callback/route.ts` — code-exchange-gated ✅
- `app/[locale]/locality-digest/unsubscribe/page.tsx` — capability-token-gated ✅
- `app/[locale]/locality-digest/actions.ts` → `subscribeLocalityDigest` — **no rate limit** ⚠️
- `app/[locale]/join/record-click.ts` → `recordReferralClick` — **no rate limit** ⚠️
- `app/[locale]/inspiration/new/actions.ts` → `extractInspirationUrl` — `getUser()`-gated ✅ (was an unauthenticated LLM call; gated in the P4.10 follow-up)
- `lib/missions/check-mission-stall.ts` — idempotent + bounded ✅

All other `createAdminClient()` sites are under `/[locale]/admin/*` (middleware-gated **and** self-gated with `getUser()` + a role check) or non-admin server actions that gate on `getUser()` before the admin write.

## Open questions

- `audit_log` / `ai_interactions` app-level inserts via `createAdminClient()` land only on cookie-less calls (service-role); the signed-in path acts as `authenticated` and is rejected by RLS. Move trust-critical audit writes to a `SECURITY DEFINER` `log_audit()` RPC so they succeed regardless of caller. Needs a schema slice (DB v2 frozen — ADR-gated).
- Anti-abuse for the intentionally-public unauthenticated writers (`subscribeLocalityDigest` — arbitrary-email enrollment + table flood; `recordReferralClick` — unbounded `clicked` rows): no shared rate-limit / double-opt-in primitive exists yet. Candidate slice.

## Related

- [audit-analytics.md](audit-analytics.md) — `audit_log` contract (service-role-only inserts)
- [identity-roles.md](identity-roles.md) — role helpers (`is_editorial`, `is_unit_admin`, `isSuperAdmin`)
- [payments-non-custody.md](payments-non-custody.md) — Razorpay webhook + verify-handler flow
- migration `20260716000002_p4_10_service_role_grants.sql` — restores `service_role` table privileges (the grant that re-armed the cookie-less surface)
