/**
 * v2 Schema · Cluster 23 · Points, Claims & Membership Add-ons
 * Tables: points_ledger, claims, membership_addons
 *
 * points_ledger: append-only; drives gamification and Saathi tier.
 * claims: allow members to assert contributions for editorial verification.
 * membership_addons: one-time purchasable upgrades layered on subscription.
 */
import { pgTable, uuid, text, timestamp, integer, index } from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// points_ledger — append-only points ledger (not a financial instrument)
// ---------------------------------------------------------------------------
export const pointsLedger = pgTable(
  'points_ledger',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id').notNull(),
    delta: integer('delta').notNull(),
    balanceAfter: integer('balance_after').notNull(),
    reason: text('reason').notNull(),
    sourceType: text('source_type'),
    sourceId: uuid('source_id'),
    awardedBy: uuid('awarded_by'),
    expiresAt: tstz('expires_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at
  },
  (t) => ({
    idxProfile: index('points_ledger_profile_idx').on(t.profileId),
    idxExpiry: index('points_ledger_expiry_idx').on(t.expiresAt),
  }),
);

export type PointsLedgerEntry = typeof pointsLedger.$inferSelect;
export type NewPointsLedgerEntry = typeof pointsLedger.$inferInsert;

// ---------------------------------------------------------------------------
// claims — member-asserted contributions awaiting editorial verification
// ---------------------------------------------------------------------------
export const claims = pgTable(
  'claims',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    claimantId: uuid('claimant_id').notNull(),
    kind: text('kind').notNull(),
    entityType: text('entity_type'),
    entityId: uuid('entity_id'),
    description: text('description').notNull(),
    evidenceUrl: text('evidence_url'),
    pointsRequested: integer('points_requested'),
    status: text('status').notNull().default('pending'),
    reviewedBy: uuid('reviewed_by'),
    reviewedAt: tstz('reviewed_at'),
    rejectionReason: text('rejection_reason'),
    pointsAwarded: integer('points_awarded'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxClaimant: index('claims_claimant_idx').on(t.claimantId),
    idxStatus: index('claims_status_idx').on(t.status),
  }),
);

export type Claim = typeof claims.$inferSelect;
export type NewClaim = typeof claims.$inferInsert;

// ---------------------------------------------------------------------------
// membership_addons — one-time purchasable upgrades
// ---------------------------------------------------------------------------
export const membershipAddons = pgTable(
  'membership_addons',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id').notNull(),
    addonKind: text('addon_kind').notNull(),
    pricePaise: integer('price_paise').notNull(),
    purchasedAt: tstz('purchased_at').defaultNow().notNull(),
    expiresAt: tstz('expires_at'),
    transactionId: uuid('transaction_id'),
    status: text('status').notNull().default('active'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at
  },
  (t) => ({
    idxProfile: index('membership_addons_profile_idx').on(t.profileId),
    idxKind: index('membership_addons_kind_idx').on(t.addonKind),
  }),
);

export type MembershipAddon = typeof membershipAddons.$inferSelect;
export type NewMembershipAddon = typeof membershipAddons.$inferInsert;
