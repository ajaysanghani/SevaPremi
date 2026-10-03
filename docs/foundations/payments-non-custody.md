# Payments — Non-Custody

## Purpose

SevaPremi handles its **own** revenue (membership, course fees, event tickets, kendra commerce) but **does not custody donations**. Donations are deep-linked to NGO/recipient checkout; SevaPremi only records the referral.

## Owns

- Razorpay integration (test + live keys, webhook handler)
- `wallets` (SevaPremi internal balances — membership credits, points, refunds)
- `transactions` (every Razorpay charge / refund / payout we initiate)
- `points_ledger` (gamification points, affiliate rewards)
- `donation_referrals` (donor_id, ngo_id, amount_intent, completed_at, external_ref) — **record, not hold**
- `webhook_events` (idempotency table for Razorpay webhooks)

## Tables (v2 cluster 17)

See [db-v2/tables.md](../db-v2/tables.md). 7 create-now tables.

## Contract (hard rule 6)

- `wallets` + `transactions` are for **SevaPremi's own revenue only**. Membership fees, course fees, event tickets, kendra orders, ad slot fees.
- Donations flow **donor → NGO directly**. SevaPremi shows the NGO's payment link / UPI; on click we log a `donation_referrals` row with `external_ref` returned (if NGO's gateway gives one). We never see the money.
- Razorpay webhook idempotency uses `event_id` (deferred decision now locked).
- Refund policy: 7-day window for memberships and course fees; events non-refundable after start.

## Used by

- [units/sevapremi-membership.md](../units/sevapremi-membership.md)
- [units/sevamilan.md](../units/sevamilan.md), [units/SwaVikas.md](../units/SwaVikas.md), [units/sevayatra.md](../units/sevayatra.md), [units/sevakendra.md](../units/sevakendra.md)
- [community/advertisements.md](../community/advertisements.md) (ad slot fees)
- Affiliate invite points credit

## Open questions

- Whether to add UPI direct (Razorpay UPI is already included; standalone UPI gateway = no).
