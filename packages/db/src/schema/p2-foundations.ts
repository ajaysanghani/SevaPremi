import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  numeric,
  jsonb,
  unique,
} from 'drizzle-orm/pg-core';

import { profiles } from './identity';
import { posts, localities } from './posts';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// idea_details — sidecar for posts.type='idea'
// ---------------------------------------------------------------------------
export const ideaDetails = pgTable('idea_details', {
  postId: uuid('post_id')
    .primaryKey()
    .references(() => posts.id, { onDelete: 'cascade' }),
  parentProblemId: uuid('parent_problem_id')
    .references(() => posts.id, { onDelete: 'cascade' })
    .notNull(),
  summaryMd: text('summary_md').notNull(),
});

export type IdeaDetail = typeof ideaDetails.$inferSelect;
export type NewIdeaDetail = typeof ideaDetails.$inferInsert;

// ---------------------------------------------------------------------------
// inspiration_details — sidecar for posts.type='inspiration'
// ---------------------------------------------------------------------------
export const inspirationDetails = pgTable('inspiration_details', {
  postId: uuid('post_id')
    .primaryKey()
    .references(() => posts.id, { onDelete: 'cascade' }),
  sourceUrl: text('source_url').notNull(),
  sourcePlatform: text('source_platform').notNull(),
  sourceCreatorHandle: text('source_creator_handle'),
  sourceLanguage: text('source_language'),
  sourceThumbnailUrl: text('source_thumbnail_url'),
  applicableCategories: text('applicable_categories').array().default([]).notNull(),
  applicableLocalityTypes: text('applicable_locality_types').array().default([]).notNull(),
  inspiresSolutionTemplateId: uuid('inspires_solution_template_id').references(() => posts.id),
  verificationStatus: text('verification_status').default('in_review').notNull(),
  verifiedBy: uuid('verified_by').references(() => profiles.id),
  verifiedAt: tstz('verified_at'),
});

export type InspirationDetail = typeof inspirationDetails.$inferSelect;
export type NewInspirationDetail = typeof inspirationDetails.$inferInsert;

// ---------------------------------------------------------------------------
// post_verifications — evidence-bearing verifies (photo / note / geo)
// ---------------------------------------------------------------------------
export const postVerifications = pgTable(
  'post_verifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    postId: uuid('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    photoUrl: text('photo_url'),
    note: text('note'),
    geoLat: numeric('geo_lat', { precision: 9, scale: 6 }),
    geoLng: numeric('geo_lng', { precision: 9, scale: 6 }),
    createdAt: tstz('created_at').defaultNow().notNull(),
  },
  (t) => [unique().on(t.postId, t.userId)],
);

export type PostVerification = typeof postVerifications.$inferSelect;
export type NewPostVerification = typeof postVerifications.$inferInsert;

// ---------------------------------------------------------------------------
// locality_digest_subscribers — free tier (Razorpay scaffold)
// ---------------------------------------------------------------------------
export const localityDigestSubscribers = pgTable(
  'locality_digest_subscribers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull(),
    localityId: uuid('locality_id').references(() => localities.id),
    locale: text('locale').default('en').notNull(),
    userId: uuid('user_id').references(() => profiles.id),
    razorpayCustomerId: text('razorpay_customer_id'),
    razorpayPlanId: text('razorpay_plan_id'),
    razorpaySubscriptionId: text('razorpay_subscription_id'),
    status: text('status').default('active').notNull(),
    consentMarketing: boolean('consent_marketing').default(false).notNull(),
    unsubscribeToken: text('unsubscribe_token').notNull().unique(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => [unique().on(t.email, t.localityId)],
);

export type LocalityDigestSubscriber = typeof localityDigestSubscribers.$inferSelect;
export type NewLocalityDigestSubscriber = typeof localityDigestSubscribers.$inferInsert;

// ---------------------------------------------------------------------------
// crisis_events — Crisis Mode landing pages (calm urgency, helplines top)
// ---------------------------------------------------------------------------
export const crisisEvents = pgTable('crisis_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  titleI18n: jsonb('title_i18n').default({}).notNull(),
  bodyMdI18n: jsonb('body_md_i18n').default({}).notNull(),
  helplinesJsonb: jsonb('helplines_jsonb').default([]).notNull(),
  onShiftEditorId: uuid('on_shift_editor_id').references(() => profiles.id),
  onShiftEditorName: text('on_shift_editor_name'),
  declaredBy: uuid('declared_by')
    .references(() => profiles.id)
    .notNull(),
  declaredAt: tstz('declared_at').defaultNow().notNull(),
  closedAt: tstz('closed_at'),
  offRampMdI18n: jsonb('off_ramp_md_i18n').default({}).notNull(),
  category: text('category').notNull(),
  localityId: uuid('locality_id').references(() => localities.id),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type CrisisEvent = typeof crisisEvents.$inferSelect;
export type NewCrisisEvent = typeof crisisEvents.$inferInsert;

// ---------------------------------------------------------------------------
// ai_suggestions — minimal shell. P1.8 owns the canonical version; if it
// lands later it can `add column ... if not exists` for additional fields.
// ---------------------------------------------------------------------------
export const aiSuggestions = pgTable('ai_suggestions', {
  id: uuid('id').primaryKey().defaultRandom(),
  surface: text('surface').notNull(),
  kind: text('kind').notNull(),
  payloadJsonb: jsonb('payload_jsonb').default({}).notNull(),
  sourceEntityType: text('source_entity_type'),
  sourceEntityId: uuid('source_entity_id'),
  status: text('status').default('pending').notNull(),
  model: text('model'),
  costUsd: numeric('cost_usd', { precision: 10, scale: 6 }),
  createdAt: tstz('created_at').defaultNow().notNull(),
  decidedBy: uuid('decided_by').references(() => profiles.id),
  decidedAt: tstz('decided_at'),
  decisionNote: text('decision_note'),
});

export type AiSuggestion = typeof aiSuggestions.$inferSelect;
export type NewAiSuggestion = typeof aiSuggestions.$inferInsert;

// ---------------------------------------------------------------------------
// editorial_inbox — per-reviewer assignment / decision log on top of
// ai_suggestions. AI never silently writes — every accept/reject runs through
// here.
// ---------------------------------------------------------------------------
export const editorialInbox = pgTable(
  'editorial_inbox',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    aiSuggestionId: uuid('ai_suggestion_id')
      .references(() => aiSuggestions.id, { onDelete: 'cascade' })
      .notNull(),
    assignedTo: uuid('assigned_to').references(() => profiles.id),
    assignedAt: tstz('assigned_at'),
    decision: text('decision'),
    decisionNote: text('decision_note'),
    decidedAt: tstz('decided_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => [unique().on(t.aiSuggestionId, t.assignedTo)],
);

export type EditorialInboxItem = typeof editorialInbox.$inferSelect;
export type NewEditorialInboxItem = typeof editorialInbox.$inferInsert;

// ---------------------------------------------------------------------------
// story_to_vastra_clickthroughs — referral chip tracking
// ---------------------------------------------------------------------------
export const storyToVastraClickthroughs = pgTable('story_to_vastra_clickthroughs', {
  id: uuid('id').primaryKey().defaultRandom(),
  storyPostId: uuid('story_post_id')
    .references(() => posts.id, { onDelete: 'cascade' })
    .notNull(),
  userId: uuid('user_id').references(() => profiles.id),
  visitorHash: text('visitor_hash'),
  vastraSlug: text('vastra_slug'),
  locale: text('locale').default('en').notNull(),
  referrerPath: text('referrer_path'),
  createdAt: tstz('created_at').defaultNow().notNull(),
});

export type StoryToVastraClickthrough = typeof storyToVastraClickthroughs.$inferSelect;
export type NewStoryToVastraClickthrough = typeof storyToVastraClickthroughs.$inferInsert;
