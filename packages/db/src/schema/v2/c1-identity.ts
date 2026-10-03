/**
 * v2 Schema · Cluster 1 · Identity & preferences
 * Tables: profiles_i18n, stakeholder_members, user_preferences,
 *         user_follows, user_interests, digest_subscriptions,
 *         notifications, invites
 * (profiles EXISTS in v1 identity.ts; consent_receipts / reformed_actor_re_entries are on-ship)
 */
import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  jsonb,
  primaryKey,
  customType,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

const citext = customType<{ data: string; driverData: string }>({
  dataType: () => 'citext',
});

// ---------------------------------------------------------------------------
// profiles_i18n — bio/tagline translations for the profiles table
// ---------------------------------------------------------------------------
export const profilesI18n = pgTable(
  'profiles_i18n',
  {
    profileId: uuid('profile_id').notNull(),
    locale: text('locale').notNull(),
    bio: text('bio'),
    tagline: text('tagline'),
    source: text('source').notNull().default('human'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.profileId, t.locale] }),
  }),
);

export type ProfileI18n = typeof profilesI18n.$inferSelect;
export type NewProfileI18n = typeof profilesI18n.$inferInsert;

// ---------------------------------------------------------------------------
// stakeholder_members — M:N profile ↔ stakeholder (RENAME ← org_members, E1)
// ---------------------------------------------------------------------------
export const stakeholderMembers = pgTable(
  'stakeholder_members',
  {
    stakeholderId: uuid('stakeholder_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    role: text('role').notNull().default('member'),
    joinedAt: tstz('joined_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.stakeholderId, t.profileId] }),
  }),
);

export type StakeholderMember = typeof stakeholderMembers.$inferSelect;
export type NewStakeholderMember = typeof stakeholderMembers.$inferInsert;

// ---------------------------------------------------------------------------
// user_preferences — typed settings per profile
// ---------------------------------------------------------------------------
export const userPreferences = pgTable('user_preferences', {
  profileId: uuid('profile_id').primaryKey().notNull(),
  notifyEmail: boolean('notify_email').default(true).notNull(),
  notifySms: boolean('notify_sms').default(false).notNull(),
  notifyInapp: boolean('notify_inapp').default(true).notNull(),
  notifyDigest: text('notify_digest').default('weekly').notNull(),
  locale: text('locale'),
  theme: text('theme').default('system').notNull(),
  privacySearchable: boolean('privacy_searchable').default(true).notNull(),
  privacyShowLocality: boolean('privacy_show_locality').default(true).notNull(),
  extras: jsonb('extras').default({}).notNull(),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type UserPreferences = typeof userPreferences.$inferSelect;
export type NewUserPreferences = typeof userPreferences.$inferInsert;

// ---------------------------------------------------------------------------
// user_follows — polymorphic follow (NEW)
// ---------------------------------------------------------------------------
export const userFollows = pgTable(
  'user_follows',
  {
    followerId: uuid('follower_id').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.followerId, t.entityType, t.entityId] }),
    idxEntityTypeid: index('user_follows_entity_type_id_idx').on(t.entityType, t.entityId),
    idxFollowerType: index('user_follows_follower_type_idx').on(t.followerId, t.entityType),
  }),
);

export type UserFollow = typeof userFollows.$inferSelect;
export type NewUserFollow = typeof userFollows.$inferInsert;

// ---------------------------------------------------------------------------
// user_interests — nightly-computed personalisation profile (EXISTS)
// ---------------------------------------------------------------------------
export const userInterests = pgTable('user_interests', {
  profileId: uuid('profile_id').primaryKey().notNull(),
  topCategories: text('top_categories').array().default([]).notNull(),
  topTags: text('top_tags').array().default([]).notNull(),
  topLocalities: uuid('top_localities').array().default([]).notNull(),
  preferredLangs: text('preferred_langs').array().default([]).notNull(),
  readingLevel: text('reading_level'),
  optedOut: boolean('opted_out').default(false).notNull(),
  lastComputedAt: tstz('last_computed_at'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type UserInterests = typeof userInterests.$inferSelect;
export type NewUserInterests = typeof userInterests.$inferInsert;

// ---------------------------------------------------------------------------
// digest_subscriptions — auto-renewing locality digest (GENERALISE)
// ---------------------------------------------------------------------------
export const digestSubscriptions = pgTable(
  'digest_subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id'),
    email: citext('email').notNull(),
    localityId: uuid('locality_id').notNull(),
    locale: text('locale').notNull().default('en'),
    tier: text('tier').notNull().default('free'),
    razorpayCustomerId: text('razorpay_customer_id'),
    razorpaySubscriptionId: text('razorpay_subscription_id'),
    status: text('status').notNull().default('pending'),
    consentMarketing: boolean('consent_marketing').default(false).notNull(),
    unsubscribeToken: text('unsubscribe_token').unique().notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    uniqueEmailLocality: uniqueIndex('digest_subscriptions_email_locality_idx').on(
      t.email,
      t.localityId,
    ),
  }),
);

export type DigestSubscription = typeof digestSubscriptions.$inferSelect;
export type NewDigestSubscription = typeof digestSubscriptions.$inferInsert;

// ---------------------------------------------------------------------------
// notifications — in-app / email / SMS notifications (NEW)
// ---------------------------------------------------------------------------
export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id').notNull(),
    kind: text('kind').notNull(),
    payload: jsonb('payload').default({}).notNull(),
    channels: text('channels').array().default([]).notNull(),
    readAt: tstz('read_at'),
    sentAt: tstz('sent_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
  },
  (t) => ({
    idxProfileRead: index('notifications_profile_read_idx').on(t.profileId, t.readAt),
  }),
);

export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;

// ---------------------------------------------------------------------------
// invites — referral / role invites (NEW)
// ---------------------------------------------------------------------------
export const invites = pgTable('invites', {
  id: uuid('id').primaryKey().defaultRandom(),
  inviterId: uuid('inviter_id').notNull(),
  token: text('token').unique().notNull(),
  targetContact: text('target_contact'),
  scope: text('scope').notNull(),
  scopeId: uuid('scope_id'),
  status: text('status').notNull().default('pending'),
  expiresAt: tstz('expires_at'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type Invite = typeof invites.$inferSelect;
export type NewInvite = typeof invites.$inferInsert;
