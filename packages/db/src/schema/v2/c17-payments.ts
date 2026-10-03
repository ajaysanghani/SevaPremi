/**
 * v2 Schema · Cluster 17 · Payments & Membership
 * Tables: membership_tiers, wallets, transactions,
 *         subscriptions, donation_referrals, webhook_events
 *
 * Non-custody rule (HR6): wallets/transactions are for SevaPremi's own
 * membership revenue only. Donations tracked via donation_referrals
 * (record, not hold).
 */
import {
  pgTable,
  uuid,
  text,
  timestamp,
  numeric,
  integer,
  jsonb,
  index,
} from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// membership_tiers
// ---------------------------------------------------------------------------
export const membershipTiers = pgTable('membership_tiers', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').unique().notNull(),
  name: text('name').notNull(),
  pricePaise: integer('price_paise').notNull(),
  intervalDays: integer('interval_days').notNull().default(365),
  features: text('features').array().notNull().default([]),
  isActive: text('is_active').notNull().default('true'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type MembershipTier = typeof membershipTiers.$inferSelect;
export type NewMembershipTier = typeof membershipTiers.$inferInsert;

// ---------------------------------------------------------------------------
// wallets — one per user, SevaPremi revenue credits only
// ---------------------------------------------------------------------------
export const wallets = pgTable('wallets', {
  id: uuid('id').primaryKey().defaultRandom(),
  profileId: uuid('profile_id').unique().notNull(),
  balancePaise: integer('balance_paise').notNull().default(0),
  currency: text('currency').notNull().default('INR'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type Wallet = typeof wallets.$inferSelect;
export type NewWallet = typeof wallets.$inferInsert;

// ---------------------------------------------------------------------------
// transactions — append-only ledger for wallet movements
// ---------------------------------------------------------------------------
export const transactions = pgTable(
  'transactions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    walletId: uuid('wallet_id').notNull(),
    kind: text('kind').notNull(),
    amountPaise: integer('amount_paise').notNull(),
    currency: text('currency').notNull().default('INR'),
    balanceAfterPaise: integer('balance_after_paise').notNull(),
    referenceType: text('reference_type'),
    referenceId: uuid('reference_id'),
    gatewayOrderId: text('gateway_order_id'),
    gatewayPaymentId: text('gateway_payment_id'),
    status: text('status').notNull().default('pending'),
    failureReason: text('failure_reason'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at
  },
  (t) => ({
    idxWallet: index('transactions_wallet_idx').on(t.walletId),
    idxStatus: index('transactions_status_idx').on(t.status),
    idxGatewayOrder: index('transactions_gateway_order_idx').on(t.gatewayOrderId),
  }),
);

export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;

// ---------------------------------------------------------------------------
// subscriptions — active membership plan per user
// ---------------------------------------------------------------------------
export const subscriptions = pgTable(
  'subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id').notNull(),
    tierId: uuid('tier_id').notNull(),
    status: text('status').notNull().default('active'),
    currentPeriodStart: tstz('current_period_start').notNull(),
    currentPeriodEnd: tstz('current_period_end').notNull(),
    cancelledAt: tstz('cancelled_at'),
    gatewaySubscriptionId: text('gateway_subscription_id'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxProfile: index('subscriptions_profile_idx').on(t.profileId),
    idxStatus: index('subscriptions_status_idx').on(t.status),
  }),
);

export type Subscription = typeof subscriptions.$inferSelect;
export type NewSubscription = typeof subscriptions.$inferInsert;

// ---------------------------------------------------------------------------
// donation_referrals — track (not hold) donor → NGO donations
// ---------------------------------------------------------------------------
export const donationReferrals = pgTable(
  'donation_referrals',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    referrerId: uuid('referrer_id').notNull(),
    donorId: uuid('donor_id'),
    ngoStakeholderId: uuid('ngo_stakeholder_id').notNull(),
    entityType: text('entity_type'),
    entityId: uuid('entity_id'),
    amountPaise: integer('amount_paise'),
    currency: text('currency').notNull().default('INR'),
    status: text('status').notNull().default('referred'),
    confirmedAt: tstz('confirmed_at'),
    externalReceiptUrl: text('external_receipt_url'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at
  },
  (t) => ({
    idxReferrer: index('donation_referrals_referrer_idx').on(t.referrerId),
    idxNgo: index('donation_referrals_ngo_idx').on(t.ngoStakeholderId),
  }),
);

export type DonationReferral = typeof donationReferrals.$inferSelect;
export type NewDonationReferral = typeof donationReferrals.$inferInsert;

// ---------------------------------------------------------------------------
// webhook_events — idempotent log of incoming payment gateway webhooks
// ---------------------------------------------------------------------------
export const webhookEvents = pgTable(
  'webhook_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provider: text('provider').notNull(),
    eventId: text('event_id').notNull(),
    eventType: text('event_type').notNull(),
    payload: text('payload').notNull(),
    processedAt: tstz('processed_at'),
    status: text('status').notNull().default('received'),
    errorMessage: text('error_message'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at
  },
  (t) => ({
    idxEventId: index('webhook_events_event_id_idx').on(t.provider, t.eventId),
    idxStatus: index('webhook_events_status_idx').on(t.status),
  }),
);

export type WebhookEvent = typeof webhookEvents.$inferSelect;
export type NewWebhookEvent = typeof webhookEvents.$inferInsert;

// ---------------------------------------------------------------------------
// affiliate_referrals — single-level affiliate invite tracking
// Attribution + point award run server-side (service_role); no client writes.
// ---------------------------------------------------------------------------
export const affiliateReferrals = pgTable(
  'affiliate_referrals',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    referrerId: uuid('referrer_id').notNull(),
    referredProfileId: uuid('referred_profile_id'),
    referralCode: text('referral_code').notNull(),
    status: text('status').notNull().default('clicked'),
    pointsAwarded: integer('points_awarded'),
    pointsLedgerId: uuid('points_ledger_id'),
    clickedAt: tstz('clicked_at').defaultNow().notNull(),
    signedUpAt: tstz('signed_up_at'),
    metadata: jsonb('metadata').default({}).notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxReferrer: index('affiliate_referrals_referrer_idx').on(t.referrerId),
    idxCode: index('affiliate_referrals_code_idx').on(t.referralCode),
  }),
);

export type AffiliateReferral = typeof affiliateReferrals.$inferSelect;
export type NewAffiliateReferral = typeof affiliateReferrals.$inferInsert;

// affiliates, partner_payouts remain [on-ship] per migration-map 3c.
