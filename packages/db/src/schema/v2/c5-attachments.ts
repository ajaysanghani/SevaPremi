/**
 * v2 Schema · Cluster 5 · Cross-cutting attachments (polymorphic)
 * Tables: media, reactions, comments, flags, moderation_actions,
 *         revisions, entity_relations, share_events (partitioned),
 *         share_attributions, referral_clickthroughs
 */
import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  numeric,
  primaryKey,
  index,
} from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// media — images/video/audio for any entity (GENERALISE ← post_media)
// ---------------------------------------------------------------------------
export const media = pgTable(
  'media',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    kind: text('kind').notNull(),
    fileBucket: text('file_bucket'),
    fileKey: text('file_key'),
    fileVisibility: text('file_visibility'),
    altText: text('alt_text'),
    captionsBucket: text('captions_bucket'),
    captionsKey: text('captions_key'),
    captionsVisibility: text('captions_visibility'),
    transcript: text('transcript'),
    width: integer('width'),
    height: integer('height'),
    durationS: integer('duration_s'),
    position: integer('position').notNull().default(0),
    createdBy: uuid('created_by').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Immutable — no updated_at
  },
  (t) => ({
    idxEntityPos: index('media_entity_position_idx').on(t.entityType, t.entityId, t.position),
  }),
);

export type Media = typeof media.$inferSelect;
export type NewMedia = typeof media.$inferInsert;

// ---------------------------------------------------------------------------
// reactions — lightweight, multi-kind per user (GENERALISE ← post_reactions)
// Composite PK allows multi-react per user (like + verify + save simultaneously)
// ---------------------------------------------------------------------------
export const reactions = pgTable(
  'reactions',
  {
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    userId: uuid('user_id').notNull(),
    kind: text('kind').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at
  },
  (t) => ({
    pk: primaryKey({ columns: [t.entityType, t.entityId, t.userId, t.kind] }),
    idxEntity: index('reactions_entity_idx').on(t.entityType, t.entityId),
  }),
);

export type Reaction = typeof reactions.$inferSelect;
export type NewReaction = typeof reactions.$inferInsert;

// ---------------------------------------------------------------------------
// comments — flat + one reply level (NEW; CLAUDE.md polymorphic comments)
// ---------------------------------------------------------------------------
export const comments = pgTable(
  'comments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    commentableType: text('commentable_type').notNull(),
    commentableId: uuid('commentable_id').notNull(),
    authorId: uuid('author_id').notNull(),
    bodyMd: text('body_md').notNull(),
    parentCommentId: uuid('parent_comment_id'),
    moderationState: text('moderation_state').notNull().default('visible'),
    flaggedAt: tstz('flagged_at'),
    flaggedReason: text('flagged_reason'),
    editedAt: tstz('edited_at'),
    deletedAt: tstz('deleted_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxCommentable: index('comments_commentable_idx').on(
      t.commentableType,
      t.commentableId,
      t.createdAt,
    ),
    idxAuthor: index('comments_author_idx').on(t.authorId),
  }),
);

export type Comment = typeof comments.$inferSelect;
export type NewComment = typeof comments.$inferInsert;

// ---------------------------------------------------------------------------
// flags — private reports (GENERALISE ← post_flags)
// ---------------------------------------------------------------------------
export const flags = pgTable(
  'flags',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    reporterId: uuid('reporter_id'),
    reason: text('reason').notNull(),
    status: text('status').notNull().default('open'),
    resolvedBy: uuid('resolved_by'),
    resolvedAt: tstz('resolved_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxEntity: index('flags_entity_idx').on(t.entityType, t.entityId),
  }),
);

export type Flag = typeof flags.$inferSelect;
export type NewFlag = typeof flags.$inferInsert;

// ---------------------------------------------------------------------------
// moderation_actions — append-only audit (GENERALISE ← post_moderation_actions)
// ---------------------------------------------------------------------------
export const moderationActions = pgTable(
  'moderation_actions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    moderatorId: uuid('moderator_id').notNull(),
    action: text('action').notNull(),
    reason: text('reason'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at
  },
  (t) => ({
    idxEntity: index('moderation_actions_entity_idx').on(t.entityType, t.entityId),
  }),
);

export type ModerationAction = typeof moderationActions.$inferSelect;
export type NewModerationAction = typeof moderationActions.$inferInsert;

// ---------------------------------------------------------------------------
// revisions — append-only text snapshots (GENERALISE ← post_revisions)
// ---------------------------------------------------------------------------
export const revisions = pgTable(
  'revisions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    locale: text('locale'),
    editorId: uuid('editor_id').notNull(),
    titleBefore: text('title_before'),
    bodyBefore: text('body_before'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at
  },
  (t) => ({
    idxEntity: index('revisions_entity_idx').on(t.entityType, t.entityId),
  }),
);

export type Revision = typeof revisions.$inferSelect;
export type NewRevision = typeof revisions.$inferInsert;

// ---------------------------------------------------------------------------
// entity_relations — typed graph edges (GENERALISE ← post_relations)
// ---------------------------------------------------------------------------
export const entityRelations = pgTable(
  'entity_relations',
  {
    fromType: text('from_type').notNull(),
    fromId: uuid('from_id').notNull(),
    toType: text('to_type').notNull(),
    toId: uuid('to_id').notNull(),
    kind: text('kind').notNull(),
    createdBy: uuid('created_by').notNull(),
    evidenceMd: text('evidence_md'),
    strength: numeric('strength', { precision: 5, scale: 4 }),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.fromType, t.fromId, t.toType, t.toId, t.kind] }),
    idxFrom: index('entity_relations_from_idx').on(t.fromType, t.fromId),
    idxTo: index('entity_relations_to_idx').on(t.toType, t.toId),
  }),
);

export type EntityRelation = typeof entityRelations.$inferSelect;
export type NewEntityRelation = typeof entityRelations.$inferInsert;

// ---------------------------------------------------------------------------
// share_events — PARTITIONED BY RANGE (created_at) monthly
// Drizzle does not natively model partitioned parents; we declare the parent table.
// The SQL migration creates the parent + initial 6-month partitions.
// ---------------------------------------------------------------------------
export const shareEvents = pgTable(
  'share_events',
  {
    id: uuid('id').defaultRandom().notNull(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    channel: text('channel').notNull(),
    userId: uuid('user_id'),
    ipHash: text('ip_hash'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at
  },
  (t) => ({
    idxEntity: index('share_events_entity_idx').on(t.entityType, t.entityId),
  }),
);

export type ShareEvent = typeof shareEvents.$inferSelect;
export type NewShareEvent = typeof shareEvents.$inferInsert;

// ---------------------------------------------------------------------------
// share_attributions — referral chain per share event
// ---------------------------------------------------------------------------
export const shareAttributions = pgTable('share_attributions', {
  shareEventId: uuid('share_event_id').primaryKey().notNull(),
  refCode: text('ref_code').unique().notNull(),
  attributedUserId: uuid('attributed_user_id'),
  attributedAt: tstz('attributed_at'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  // Append-only — no updated_at
});

export type ShareAttribution = typeof shareAttributions.$inferSelect;
export type NewShareAttribution = typeof shareAttributions.$inferInsert;

// ---------------------------------------------------------------------------
// referral_clickthroughs (RENAME ← story_to_vastra_clickthroughs)
// ---------------------------------------------------------------------------
export const referralClickthroughs = pgTable(
  'referral_clickthroughs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    targetKind: text('target_kind').notNull(),
    targetUrl: text('target_url'),
    userId: uuid('user_id'),
    ipHash: text('ip_hash'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at
  },
  (t) => ({
    idxEntity: index('referral_clickthroughs_entity_idx').on(t.entityType, t.entityId),
  }),
);

export type ReferralClickthrough = typeof referralClickthroughs.$inferSelect;
export type NewReferralClickthrough = typeof referralClickthroughs.$inferInsert;
