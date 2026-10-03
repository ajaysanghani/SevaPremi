import { pgTable, uuid, text, timestamp, boolean, index } from 'drizzle-orm/pg-core';
import { profiles } from './identity';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// =============================================================================
// hub_interest_signals — CoCreation Hub "Apply to Start a Hub" leads (P4.6
// Slice B, ADR 021). PII columns: contact_name, phone, email, locality_text;
// RLS in supabase/migrations/20260712000010_hub_interest_signals.sql limits
// SELECT to editorial. CHECK sets are pinned to the validators by
// packages/db/src/__tests__/validator-hub-interest-parity.test.ts.
// =============================================================================
export const hubInterestSignals = pgTable(
  'hub_interest_signals',
  {
    id: uuid('id').primaryKey().defaultRandom(),

    orgType: text('org_type').notNull(),
    orgName: text('org_name').notNull(),

    contactName: text('contact_name').notNull(),
    roleInOrg: text('role_in_org'),
    phone: text('phone').notNull(),
    email: text('email'),

    localityText: text('locality_text').notNull(),
    expectedMembers: text('expected_members'),
    circlesInterested: text('circles_interested').array().notNull().default([]),

    whyText: text('why_text'),

    contactConsentConfirmed: boolean('contact_consent_confirmed').notNull().default(false),

    source: text('source').notNull().default('landing_page'),
    referrerUrl: text('referrer_url'),
    utmSource: text('utm_source'),
    utmCampaign: text('utm_campaign'),

    userId: uuid('user_id').references(() => profiles.id, { onDelete: 'set null' }),

    createdAt: tstz('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('his_created_idx').on(t.createdAt.desc()),
    index('his_org_type_idx').on(t.orgType),
    index('his_user_idx').on(t.userId),
  ],
);

export type HubInterestSignal = typeof hubInterestSignals.$inferSelect;
export type NewHubInterestSignal = typeof hubInterestSignals.$inferInsert;
