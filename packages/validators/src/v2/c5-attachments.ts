/**
 * v2 Validators · Cluster 5 · Cross-cutting attachments
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const MediaEntityTypeEnum = z.enum([
  'content',
  'action_circle',
  'local_circle',
  'event',
  'sevashop_listing',
  'compass_corpus_item',
  'micro_grant',
  'yatra',
  'swavikas_module',
]);
export type MediaEntityType = z.infer<typeof MediaEntityTypeEnum>;

export const MediaKindEnum = z.enum(['image', 'video', 'audio']);
export type MediaKind = z.infer<typeof MediaKindEnum>;

export const ReactionEntityTypeEnum = z.enum([
  'content',
  'action_circle',
  'local_circle',
  'event',
  'stakeholder',
  'profile',
]);
export type ReactionEntityType = z.infer<typeof ReactionEntityTypeEnum>;

export const ReactionKindEnum = z.enum(['like', 'verify', 'save', 'share']);
export type ReactionKind = z.infer<typeof ReactionKindEnum>;

export const CommentableTypeEnum = z.enum([
  'content',
  'action_circle',
  'local_circle',
  'event',
  'sevashop_listing',
  'swavikas_track',
  'swavikas_module',
  'yatra',
  'webinar',
]);
export type CommentableType = z.infer<typeof CommentableTypeEnum>;

export const CommentModerationStateEnum = z.enum(['visible', 'hidden', 'removed']);
export type CommentModerationState = z.infer<typeof CommentModerationStateEnum>;

export const FlagReasonEnum = z.enum([
  'spam',
  'abuse',
  'misinformation',
  'off_topic',
  'duplicate',
  'illegal',
  'other',
]);
export type FlagReason = z.infer<typeof FlagReasonEnum>;

export const FlagStatusEnum = z.enum(['open', 'reviewing', 'upheld', 'dismissed']);
export type FlagStatus = z.infer<typeof FlagStatusEnum>;

export const ModerationActionEnum = z.enum([
  'hide',
  'unhide',
  'remove',
  'restore',
  'feature',
  'unfeature',
  'warn_author',
  'adopt_editorial',
  'lock',
  'unlock',
]);
export type ModerationActionKind = z.infer<typeof ModerationActionEnum>;

export const EntityRelationKindEnum = z.enum([
  'related_to',
  'causes',
  'caused_by',
  'duplicate_of',
  'derived_from',
  'parent_of',
  'child_of',
  'addresses',
]);
export type EntityRelationKind = z.infer<typeof EntityRelationKindEnum>;

const StorageVisibilityEnum = z.enum(['public', 'private', 'pii']);

// ---------------------------------------------------------------------------
// media
// ---------------------------------------------------------------------------
export const MediaInsertSchema = z.object({
  id: z.string().uuid().optional(),
  entityType: MediaEntityTypeEnum,
  entityId: z.string().uuid(),
  kind: MediaKindEnum,
  fileBucket: z.string().optional(),
  fileKey: z.string().optional(),
  fileVisibility: StorageVisibilityEnum.optional(),
  altText: z.string().max(500).optional(),
  captionsBucket: z.string().optional(),
  captionsKey: z.string().optional(),
  captionsVisibility: StorageVisibilityEnum.optional(),
  transcript: z.string().optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  durationS: z.number().int().min(0).optional(),
  position: z.number().int().min(0).default(0),
  createdBy: z.string().uuid(),
});
export type MediaInsert = z.infer<typeof MediaInsertSchema>;

export const MediaSelectSchema = MediaInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
});
export type MediaSelect = z.infer<typeof MediaSelectSchema>;

// ---------------------------------------------------------------------------
// reactions
// ---------------------------------------------------------------------------
export const ReactionInsertSchema = z.object({
  entityType: ReactionEntityTypeEnum,
  entityId: z.string().uuid(),
  userId: z.string().uuid(),
  kind: ReactionKindEnum,
});
export type ReactionInsert = z.infer<typeof ReactionInsertSchema>;

export const ReactionSelectSchema = ReactionInsertSchema.extend({
  createdAt: z.date(),
});
export type ReactionSelect = z.infer<typeof ReactionSelectSchema>;

// ---------------------------------------------------------------------------
// comments
// ---------------------------------------------------------------------------
export const CommentInsertSchema = z.object({
  id: z.string().uuid().optional(),
  commentableType: CommentableTypeEnum,
  commentableId: z.string().uuid(),
  authorId: z.string().uuid(),
  bodyMd: z.string().min(1).max(10000),
  parentCommentId: z.string().uuid().optional(),
});
export type CommentInsert = z.infer<typeof CommentInsertSchema>;

export const CommentSelectSchema = CommentInsertSchema.extend({
  id: z.string().uuid(),
  moderationState: CommentModerationStateEnum.default('visible'),
  flaggedAt: z.date().optional(),
  flaggedReason: z.string().optional(),
  editedAt: z.date().optional(),
  deletedAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type CommentSelect = z.infer<typeof CommentSelectSchema>;

// ---------------------------------------------------------------------------
// flags
// ---------------------------------------------------------------------------
export const FlagInsertSchema = z.object({
  id: z.string().uuid().optional(),
  entityType: z.string().min(1).max(80),
  entityId: z.string().uuid(),
  reporterId: z.string().uuid().optional(),
  reason: FlagReasonEnum,
  status: FlagStatusEnum.default('open'),
});
export type FlagInsert = z.infer<typeof FlagInsertSchema>;

export const FlagSelectSchema = FlagInsertSchema.extend({
  id: z.string().uuid(),
  resolvedBy: z.string().uuid().optional(),
  resolvedAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type FlagSelect = z.infer<typeof FlagSelectSchema>;

// ---------------------------------------------------------------------------
// moderation_actions
// ---------------------------------------------------------------------------
export const ModerationActionInsertSchema = z.object({
  id: z.string().uuid().optional(),
  entityType: z.string().min(1).max(80),
  entityId: z.string().uuid(),
  moderatorId: z.string().uuid(),
  action: ModerationActionEnum,
  reason: z.string().max(2000).optional(),
});
export type ModerationActionInsert = z.infer<typeof ModerationActionInsertSchema>;

export const ModerationActionSelectSchema = ModerationActionInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
});
export type ModerationActionSelect = z.infer<typeof ModerationActionSelectSchema>;

// ---------------------------------------------------------------------------
// revisions
// ---------------------------------------------------------------------------
export const RevisionInsertSchema = z.object({
  id: z.string().uuid().optional(),
  entityType: z.string().min(1).max(80),
  entityId: z.string().uuid(),
  locale: z.string().max(10).optional(),
  editorId: z.string().uuid(),
  titleBefore: z.string().optional(),
  bodyBefore: z.string().optional(),
});
export type RevisionInsert = z.infer<typeof RevisionInsertSchema>;

export const RevisionSelectSchema = RevisionInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
});
export type RevisionSelect = z.infer<typeof RevisionSelectSchema>;

// ---------------------------------------------------------------------------
// entity_relations
// ---------------------------------------------------------------------------
export const EntityRelationInsertSchema = z.object({
  fromType: z.string().min(1).max(80),
  fromId: z.string().uuid(),
  toType: z.string().min(1).max(80),
  toId: z.string().uuid(),
  kind: EntityRelationKindEnum,
  createdBy: z.string().uuid(),
  evidenceMd: z.string().optional(),
  strength: z.number().min(0).max(1).optional(),
});
export type EntityRelationInsert = z.infer<typeof EntityRelationInsertSchema>;

export const EntityRelationSelectSchema = EntityRelationInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type EntityRelationSelect = z.infer<typeof EntityRelationSelectSchema>;

// ---------------------------------------------------------------------------
// share_events
// ---------------------------------------------------------------------------
export const ShareEventInsertSchema = z.object({
  id: z.string().uuid().optional(),
  entityType: z.string().min(1).max(80),
  entityId: z.string().uuid(),
  channel: z.string().min(1).max(80),
  userId: z.string().uuid().optional(),
  ipHash: z.string().max(64).optional(),
});
export type ShareEventInsert = z.infer<typeof ShareEventInsertSchema>;

export const ShareEventSelectSchema = ShareEventInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
});
export type ShareEventSelect = z.infer<typeof ShareEventSelectSchema>;

// ---------------------------------------------------------------------------
// share_attributions
// ---------------------------------------------------------------------------
export const ShareAttributionInsertSchema = z.object({
  shareEventId: z.string().uuid(),
  refCode: z.string().min(1).max(100),
  attributedUserId: z.string().uuid().optional(),
  attributedAt: z.date().optional(),
});
export type ShareAttributionInsert = z.infer<typeof ShareAttributionInsertSchema>;

export const ShareAttributionSelectSchema = ShareAttributionInsertSchema.extend({
  createdAt: z.date(),
});
export type ShareAttributionSelect = z.infer<typeof ShareAttributionSelectSchema>;

// ---------------------------------------------------------------------------
// referral_clickthroughs
// ---------------------------------------------------------------------------
export const ReferralClickthroughInsertSchema = z.object({
  id: z.string().uuid().optional(),
  entityType: z.enum(['content', 'sevashop_listing']),
  entityId: z.string().uuid(),
  targetKind: z.string().min(1).max(80),
  targetUrl: z.string().url().optional(),
  userId: z.string().uuid().optional(),
  ipHash: z.string().max(64).optional(),
});
export type ReferralClickthroughInsert = z.infer<typeof ReferralClickthroughInsertSchema>;

export const ReferralClickthroughSelectSchema = ReferralClickthroughInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
});
export type ReferralClickthroughSelect = z.infer<typeof ReferralClickthroughSelectSchema>;
