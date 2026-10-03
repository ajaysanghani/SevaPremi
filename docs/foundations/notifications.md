# Notifications

## Purpose

Single notification fan-out: email (Resend), WhatsApp (MSG91), in-app (DB-backed). One sender contract, three channels, opt-in per channel per category.

## Owns

- `notification_preferences` (user_id, channel, category, enabled_at)
- `notification_outbox` (queued sends with channel + template + payload)
- `notification_log` (sent / failed / opened — append-only)
- Resend wrapper, MSG91 wrapper in `packages/notifications` (create when needed)

## Tables

Folded into v2 cluster 21 (observability) or cluster 22 (system) — see [db-v2/tables.md](../db-v2/tables.md). Exact location to confirm in P3.0.

## Contract

- Every send is **template-driven**, never freeform. Templates live in code + are reviewed.
- A user must have **opt-in** for non-transactional sends (newsletter, near-you digest). Transactional sends (membership receipt, certificate issued) ship regardless of opt-in.
- WhatsApp uses MSG91 templates pre-approved by Meta.
- Email uses Resend with verified domain `sevapremi.org`.
- Outbox pattern: server action writes to `notification_outbox`, a cron/edge job drains it. Never block the request on a third-party send.

## Channels

| Channel  | Provider | Best for                                   |
| -------- | -------- | ------------------------------------------ |
| Email    | Resend   | Receipts, digests, long-form announcements |
| WhatsApp | MSG91    | Time-sensitive (event reminder, OTP)       |
| In-app   | DB poll  | Activity feed, mentions, endorsements      |

## Used by

- Every unit (receipts, reminders, attestations)
- [community/problems-solutions-stories.md](../community/problems-solutions-stories.md) (stage transitions)
- [governance/councils.md](../governance/councils.md) (meeting invites, decision notifications)

## Open questions

- Whether to add SMS as a fourth channel (MSG91 supports it; defer until WA delivery < 90%).
