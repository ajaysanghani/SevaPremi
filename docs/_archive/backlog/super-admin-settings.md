# Super-Admin Settings Backlog

Configurable values that are currently hardcoded in application code and should
eventually be editable via a super-admin settings panel backed by `system_config`.

---

## invite.accept.points (default: 10)

Configurable via `system_config`. Currently hardcoded as `REFERRAL_POINTS = 10`
in `apps/web/app/auth/callback/route.ts`.

Controls how many points a SevaSaathi earns when someone they referred completes
sign-up.

Changing this value only affects future awards; existing `points_ledger` rows and
`affiliate_referrals.points_awarded` values are not retroactively adjusted.

**Where to wire it:** Replace the constant with a service-role query:

```ts
const { data } = await admin
  .from('system_config')
  .select('value')
  .eq('key', 'invite.accept.points')
  .maybeSingle();
const REFERRAL_POINTS = parseInt(data?.value ?? '10', 10);
```
