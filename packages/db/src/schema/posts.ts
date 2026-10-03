import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  smallint,
  numeric,
  jsonb,
  primaryKey,
  index,
  customType,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';

import { profiles } from './identity';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// PostGIS geography — Drizzle has no native type; stored/read as WKT text.
const geography = customType<{ data: string; driverData: string }>({
  dataType: () => 'geography',
});

export const localities = pgTable(
  'localities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull(),
    // 23-value/4-class LGD-aligned taxonomy (ADR 016) — see
    // packages/validators/src/location-types.ts for the canonical map.
    layer: text('layer').notNull(),
    parentId: uuid('parent_id').references((): AnyPgColumn => localities.id),
    // trigger-maintained (ADR 016 `localities_build_path`) — root-first, incl. self.
    path: text('path').array().default([]).notNull(),
    canonicalUrlPath: text('canonical_url_path').unique(),
    lgdCode: text('lgd_code').unique(),
    censusCode: text('census_code').unique(),
    isActive: boolean('is_active').default(true).notNull(),
    aliases: text('aliases').array().default([]).notNull(),
    pincodes: text('pincodes').array().default([]).notNull(),
    name: text('name').notNull(),
    nameLocal: text('name_local'),
    center: geography('center'),
    boundary: geography('boundary'),
    osmAdminLevel: smallint('osm_admin_level'),
    archetype: text('archetype'),
    isEmergentSite: boolean('is_emergent_site').default(false).notNull(),
    metadata: jsonb('metadata').default({}).notNull(),
    createdBy: uuid('created_by'),
    source: text('source').notNull().default('editorial'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxParentSlug: index('localities_parent_slug_idx').on(t.parentId, t.slug),
    idxLayer: index('localities_layer_idx').on(t.layer),
  }),
);

export type Locality = typeof localities.$inferSelect;
export type NewLocality = typeof localities.$inferInsert;

export const tagRegistry = pgTable('tag_registry', {
  canonicalTag: text('canonical_tag').primaryKey(),
  displayLabelI18n: jsonb('display_label_i18n').default({}).notNull(),
  aliases: text('aliases').array().default([]).notNull(),
  category: text('category'),
  status: text('status').default('suggested').notNull(),
  replacesWith: text('replaces_with').references((): AnyPgColumn => tagRegistry.canonicalTag),
  usageCount: integer('usage_count').default(0).notNull(),
  approvedBy: uuid('approved_by').references(() => profiles.id),
  approvedAt: tstz('approved_at'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type TagRegistry = typeof tagRegistry.$inferSelect;
export type NewTagRegistry = typeof tagRegistry.$inferInsert;

export const categoryMeta = pgTable('category_meta', {
  category: text('category').primaryKey(),
  sensitive: boolean('sensitive').default(false).notNull(),
  notes: text('notes'),
});

export type CategoryMeta = typeof categoryMeta.$inferSelect;
export type NewCategoryMeta = typeof categoryMeta.$inferInsert;

export const posts = pgTable('posts', {
  id: uuid('id').primaryKey().defaultRandom(),
  type: text('type').notNull(),
  slug: text('slug').notNull().unique(),
  authorId: uuid('author_id')
    .references(() => profiles.id)
    .notNull(),
  localityId: uuid('locality_id').references(() => localities.id),
  sourceLang: text('source_lang').notNull(),
  sourceModality: text('source_modality').default('text').notNull(),
  visibility: text('visibility').default('public').notNull(),
  moderationStatus: text('moderation_status').default('visible').notNull(),
  isEditorial: boolean('is_editorial').default(false).notNull(),
  adoptedFromEditorial: boolean('adopted_from_editorial').default(false).notNull(),
  adoptedAt: tstz('adopted_at'),
  adoptedBy: uuid('adopted_by').references(() => profiles.id),
  flagCount: integer('flag_count').default(0).notNull(),
  viewCount: integer('view_count').default(0).notNull(),
  editedAt: tstz('edited_at'),
  geoBlockedIn: text('geo_blocked_in').array().default([]).notNull(),
  canonicalPostId: uuid('canonical_post_id').references((): AnyPgColumn => posts.id),
  tags: text('tags').array().default([]).notNull(),
  likeCount: integer('like_count').default(0).notNull(),
  verifyCount: integer('verify_count').default(0).notNull(),
  saveCount: integer('save_count').default(0).notNull(),
  shareCount: integer('share_count').default(0).notNull(),
  commentCount: integer('comment_count').default(0).notNull(),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;

export const postI18n = pgTable(
  'post_i18n',
  {
    postId: uuid('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    locale: text('locale').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
  },
  (t) => [primaryKey({ columns: [t.postId, t.locale] })],
);

export type PostI18n = typeof postI18n.$inferSelect;
export type NewPostI18n = typeof postI18n.$inferInsert;

export const postMedia = pgTable('post_media', {
  id: uuid('id').primaryKey().defaultRandom(),
  postId: uuid('post_id')
    .references(() => posts.id, { onDelete: 'cascade' })
    .notNull(),
  kind: text('kind').notNull(),
  storagePath: text('storage_path').notNull(),
  publicUrl: text('public_url'),
  width: integer('width'),
  height: integer('height'),
  durationS: integer('duration_s'),
  altText: text('alt_text'),
  captionsPath: text('captions_path'),
  transcript: text('transcript'),
  position: integer('position').default(0).notNull(),
  createdBy: uuid('created_by')
    .references(() => profiles.id)
    .notNull(),
  createdAt: tstz('created_at').defaultNow().notNull(),
});

export type PostMedia = typeof postMedia.$inferSelect;
export type NewPostMedia = typeof postMedia.$inferInsert;

export const problemDetails = pgTable('problem_details', {
  postId: uuid('post_id')
    .primaryKey()
    .references(() => posts.id, { onDelete: 'cascade' }),
  category: text('category').notNull(),
  severity: smallint('severity').notNull(),
  status: text('status').default('reported').notNull(),
  statusChangedAt: tstz('status_changed_at').defaultNow().notNull(),
  statusChangedBy: uuid('status_changed_by').references(() => profiles.id),
  pincode: text('pincode'),
  lat: numeric('lat', { precision: 9, scale: 6 }),
  lng: numeric('lng', { precision: 9, scale: 6 }),
});

export type ProblemDetail = typeof problemDetails.$inferSelect;
export type NewProblemDetail = typeof problemDetails.$inferInsert;

export const postReactions = pgTable(
  'post_reactions',
  {
    postId: uuid('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    kind: text('kind').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.postId, t.userId, t.kind] })],
);

export type PostReaction = typeof postReactions.$inferSelect;
export type NewPostReaction = typeof postReactions.$inferInsert;

export const postFlags = pgTable('post_flags', {
  id: uuid('id').primaryKey().defaultRandom(),
  postId: uuid('post_id')
    .references(() => posts.id, { onDelete: 'cascade' })
    .notNull(),
  reporterId: uuid('reporter_id').references(() => profiles.id),
  reason: text('reason').notNull(),
  note: text('note'),
  status: text('status').default('open').notNull(),
  createdAt: tstz('created_at').defaultNow().notNull(),
  resolvedBy: uuid('resolved_by').references(() => profiles.id),
  resolvedAt: tstz('resolved_at'),
});

export type PostFlag = typeof postFlags.$inferSelect;
export type NewPostFlag = typeof postFlags.$inferInsert;

export const postModerationActions = pgTable('post_moderation_actions', {
  id: uuid('id').primaryKey().defaultRandom(),
  postId: uuid('post_id')
    .references(() => posts.id, { onDelete: 'cascade' })
    .notNull(),
  moderatorId: uuid('moderator_id')
    .references(() => profiles.id)
    .notNull(),
  action: text('action').notNull(),
  reason: text('reason'),
  createdAt: tstz('created_at').defaultNow().notNull(),
});

export type PostModerationAction = typeof postModerationActions.$inferSelect;
export type NewPostModerationAction = typeof postModerationActions.$inferInsert;

export const moderatorRoles = pgTable('moderator_roles', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  role: text('role').notNull(),
  scopeLocalityId: uuid('scope_locality_id').references(() => localities.id),
  scopeLanguage: text('scope_language'),
  scopeCategory: text('scope_category'),
  grantedBy: uuid('granted_by')
    .references(() => profiles.id)
    .notNull(),
  grantedAt: tstz('granted_at').notNull(),
  revokedAt: tstz('revoked_at'),
});

export type ModeratorRole = typeof moderatorRoles.$inferSelect;
export type NewModeratorRole = typeof moderatorRoles.$inferInsert;

export const postFeatures = pgTable('post_features', {
  id: uuid('id').primaryKey().defaultRandom(),
  postId: uuid('post_id')
    .references(() => posts.id, { onDelete: 'cascade' })
    .notNull(),
  scope: text('scope').notNull(),
  scopeValue: text('scope_value'),
  priority: integer('priority').default(0).notNull(),
  startsAt: tstz('starts_at').defaultNow().notNull(),
  endsAt: tstz('ends_at').notNull(),
  featuredBy: uuid('featured_by')
    .references(() => profiles.id)
    .notNull(),
  reason: text('reason'),
  createdAt: tstz('created_at').defaultNow().notNull(),
});

export type PostFeature = typeof postFeatures.$inferSelect;
export type NewPostFeature = typeof postFeatures.$inferInsert;

export const postShareEvents = pgTable('post_share_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  postId: uuid('post_id')
    .references(() => posts.id, { onDelete: 'cascade' })
    .notNull(),
  channel: text('channel').notNull(),
  userId: uuid('user_id').references(() => profiles.id),
  ipHash: text('ip_hash'),
  createdAt: tstz('created_at').defaultNow().notNull(),
});

export type PostShareEvent = typeof postShareEvents.$inferSelect;
export type NewPostShareEvent = typeof postShareEvents.$inferInsert;

export const postRevisions = pgTable('post_revisions', {
  id: uuid('id').primaryKey().defaultRandom(),
  postId: uuid('post_id')
    .references(() => posts.id, { onDelete: 'cascade' })
    .notNull(),
  locale: text('locale').notNull(),
  editorId: uuid('editor_id')
    .references(() => profiles.id)
    .notNull(),
  titleBefore: text('title_before').notNull(),
  bodyBefore: text('body_before').notNull(),
  editedAt: tstz('edited_at').notNull(),
  reason: text('reason'),
});

export type PostRevision = typeof postRevisions.$inferSelect;
export type NewPostRevision = typeof postRevisions.$inferInsert;

export const shareAttributions = pgTable('share_attributions', {
  shareEventId: uuid('share_event_id')
    .primaryKey()
    .references(() => postShareEvents.id, { onDelete: 'cascade' }),
  refCode: text('ref_code').notNull().unique(),
  attributedUserId: uuid('attributed_user_id').references(() => profiles.id),
  attributedAt: tstz('attributed_at'),
});

export type ShareAttribution = typeof shareAttributions.$inferSelect;
export type NewShareAttribution = typeof shareAttributions.$inferInsert;

export const userInterests = pgTable('user_interests', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => profiles.id, { onDelete: 'cascade' }),
  topCategories: text('top_categories').array().default([]).notNull(),
  topTags: text('top_tags').array().default([]).notNull(),
  topLocalities: uuid('top_localities').array().default([]).notNull(),
  preferredLangs: text('preferred_langs').array().default([]).notNull(),
  readingLevel: text('reading_level'),
  optedOut: boolean('opted_out').default(false).notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type UserInterest = typeof userInterests.$inferSelect;
export type NewUserInterest = typeof userInterests.$inferInsert;

export const rateLimitPolicies = pgTable('rate_limit_policies', {
  id: uuid('id').primaryKey().defaultRandom(),
  tier: text('tier').notNull(),
  action: text('action').notNull(),
  limitValue: integer('limit_value').notNull(),
  windowSec: integer('window_sec').notNull(),
  notes: text('notes'),
  updatedBy: uuid('updated_by')
    .references(() => profiles.id)
    .notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type RateLimitPolicy = typeof rateLimitPolicies.$inferSelect;
export type NewRateLimitPolicy = typeof rateLimitPolicies.$inferInsert;

export const rateLimitCounters = pgTable(
  'rate_limit_counters',
  {
    subjectKey: text('subject_key').notNull(),
    action: text('action').notNull(),
    windowStart: tstz('window_start').notNull(),
    count: integer('count').default(0).notNull(),
  },
  (t) => [primaryKey({ columns: [t.subjectKey, t.action, t.windowStart] })],
);

export type RateLimitCounter = typeof rateLimitCounters.$inferSelect;
export type NewRateLimitCounter = typeof rateLimitCounters.$inferInsert;

export const postDuplicateSuggestions = pgTable('post_duplicate_suggestions', {
  id: uuid('id').primaryKey().defaultRandom(),
  postId: uuid('post_id')
    .references(() => posts.id, { onDelete: 'cascade' })
    .notNull(),
  suggestedCanonicalId: uuid('suggested_canonical_id')
    .references(() => posts.id, { onDelete: 'cascade' })
    .notNull(),
  score: numeric('score', { precision: 4, scale: 3 }).notNull(),
  source: text('source').notNull(),
  suggestedBy: uuid('suggested_by').references(() => profiles.id),
  status: text('status').default('open').notNull(),
  createdAt: tstz('created_at').defaultNow().notNull(),
  resolvedBy: uuid('resolved_by').references(() => profiles.id),
  resolvedAt: tstz('resolved_at'),
});

export type PostDuplicateSuggestion = typeof postDuplicateSuggestions.$inferSelect;
export type NewPostDuplicateSuggestion = typeof postDuplicateSuggestions.$inferInsert;

export const systemThresholds = pgTable('system_thresholds', {
  id: uuid('id').primaryKey().defaultRandom(),
  key: text('key').notNull(),
  scopeLocalityId: uuid('scope_locality_id').references(() => localities.id),
  scopeCategory: text('scope_category'),
  value: integer('value').notNull(),
  notes: text('notes'),
  updatedBy: uuid('updated_by')
    .references(() => profiles.id)
    .notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type SystemThreshold = typeof systemThresholds.$inferSelect;
export type NewSystemThreshold = typeof systemThresholds.$inferInsert;

export const seedRuns = pgTable('seed_runs', {
  seedName: text('seed_name').primaryKey(),
  ranAt: tstz('ran_at').defaultNow().notNull(),
  ranBy: text('ran_by').notNull(),
  rowCount: integer('row_count').notNull(),
});

export type SeedRun = typeof seedRuns.$inferSelect;
export type NewSeedRun = typeof seedRuns.$inferInsert;
