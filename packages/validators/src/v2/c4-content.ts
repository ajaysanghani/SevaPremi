/**
 * v2 Validators · Cluster 4 · Content core + sidecars
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const ContentTypeEnum = z.enum([
  'problem',
  'idea',
  'solution_blueprint',
  'story',
  'inspiration',
  'news',
]);
export type ContentType = z.infer<typeof ContentTypeEnum>;

export const ContentSourceModalityEnum = z.enum(['text', 'voice', 'image_ocr']);
export type ContentSourceModality = z.infer<typeof ContentSourceModalityEnum>;

export const ContentVisibilityEnum = z.enum(['public', 'unlisted', 'private']);
export type ContentVisibility = z.infer<typeof ContentVisibilityEnum>;

export const ContentModerationStateEnum = z.enum(['visible', 'under_review', 'hidden', 'removed']);
export type ContentModerationState = z.infer<typeof ContentModerationStateEnum>;

export const ProblemStatusEnum = z.enum([
  'reported',
  'acknowledged',
  'in_progress',
  'resolved',
  'archived',
]);
export type ProblemStatus = z.infer<typeof ProblemStatusEnum>;

export const SolutionWorkflowStateEnum = z.enum([
  'draft',
  'in_review',
  'active',
  'rejected',
  'archived',
]);
export type SolutionWorkflowState = z.infer<typeof SolutionWorkflowStateEnum>;

export const BeneficiaryValidationStatusEnum = z.enum(['pending', 'validated', 'waived']);
export type BeneficiaryValidationStatus = z.infer<typeof BeneficiaryValidationStatusEnum>;

export const StoryKindEnum = z.enum(['success', 'failure', 'interim']);
export type StoryKind = z.infer<typeof StoryKindEnum>;

export const InspirationPlatformEnum = z.enum([
  'youtube',
  'x',
  'news',
  'blog',
  'facebook',
  'instagram',
  'tiktok',
  'other',
]);
export type InspirationPlatform = z.infer<typeof InspirationPlatformEnum>;

export const InspirationWorkflowStateEnum = z.enum(['draft', 'in_review', 'active', 'rejected']);
export type InspirationWorkflowState = z.infer<typeof InspirationWorkflowStateEnum>;

export const DuplicateSuggestionSourceEnum = z.enum(['heuristic', 'user', 'ai']);
export type DuplicateSuggestionSource = z.infer<typeof DuplicateSuggestionSourceEnum>;

export const DuplicateSuggestionStatusEnum = z.enum(['open', 'accepted', 'rejected']);
export type DuplicateSuggestionStatus = z.infer<typeof DuplicateSuggestionStatusEnum>;

export const ContentFeatureScopeEnum = z.enum(['homepage', 'locality', 'category', 'tag']);
export type ContentFeatureScope = z.infer<typeof ContentFeatureScopeEnum>;

export const RetrospectiveEntityTypeEnum = z.enum(['content', 'action_circle']);
export type RetrospectiveEntityType = z.infer<typeof RetrospectiveEntityTypeEnum>;

export const RetrospectiveOutcomeEnum = z.enum(['success', 'abandoned']);
export type RetrospectiveOutcome = z.infer<typeof RetrospectiveOutcomeEnum>;

const StorageVisibilityEnum = z.enum(['public', 'private', 'pii']);

// ---------------------------------------------------------------------------
// content
// ---------------------------------------------------------------------------
export const ContentInsertSchema = z.object({
  id: z.string().uuid().optional(),
  type: ContentTypeEnum,
  slug: z.string().min(1).max(300),
  authorId: z.string().uuid(),
  localityId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  sourceLang: z.string().min(2).max(10).default('en'),
  sourceModality: ContentSourceModalityEnum.default('text'),
  visibility: ContentVisibilityEnum.default('public'),
  moderationState: ContentModerationStateEnum.default('visible'),
  currentStage: z.string().max(80).optional(),
  canonicalContentId: z.string().uuid().optional(),
  isEditorial: z.boolean().default(false),
  adoptedFromEditorial: z.boolean().default(false),
  adoptedAt: z.date().optional(),
  adoptedBy: z.string().uuid().optional(),
  staticOgBucket: z.string().optional(),
  staticOgKey: z.string().optional(),
  staticOgVisibility: StorageVisibilityEnum.optional(),
  geoBlockedIn: z.array(z.string()).default([]),
  tagsCache: z.array(z.string()).default([]),
  deletedAt: z.date().optional(),
});
export type ContentInsert = z.infer<typeof ContentInsertSchema>;

export const ContentSelectSchema = ContentInsertSchema.extend({
  id: z.string().uuid(),
  likeCount: z.number().int().default(0),
  verifyCount: z.number().int().default(0),
  saveCount: z.number().int().default(0),
  shareCount: z.number().int().default(0),
  commentCount: z.number().int().default(0),
  flagCount: z.number().int().default(0),
  viewCount: z.number().int().default(0),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type ContentSelect = z.infer<typeof ContentSelectSchema>;

// ---------------------------------------------------------------------------
// content_i18n
// ---------------------------------------------------------------------------
export const ContentI18nInsertSchema = z.object({
  contentId: z.string().uuid(),
  locale: z.string().min(2).max(10),
  title: z.string().min(1).max(500),
  bodyMd: z.string().optional(),
  summaryMd: z.string().max(2000).optional(),
  source: z.enum(['human', 'machine']).default('human'),
});
export type ContentI18nInsert = z.infer<typeof ContentI18nInsertSchema>;

export const ContentI18nSelectSchema = ContentI18nInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type ContentI18nSelect = z.infer<typeof ContentI18nSelectSchema>;

// ---------------------------------------------------------------------------
// problem_details
// ---------------------------------------------------------------------------
export const ProblemDetailsInsertSchema = z.object({
  contentId: z.string().uuid(),
  severity: z.number().int().min(1).max(5).optional(),
  status: ProblemStatusEnum.default('reported'),
  pincode: z.string().max(10).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  beneficiaryCount: z.number().int().min(0).optional(),
});
export type ProblemDetailsInsert = z.infer<typeof ProblemDetailsInsertSchema>;

export const ProblemDetailsSelectSchema = ProblemDetailsInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type ProblemDetailsSelect = z.infer<typeof ProblemDetailsSelectSchema>;

// ---------------------------------------------------------------------------
// idea_details
// ---------------------------------------------------------------------------
export const IdeaDetailsInsertSchema = z.object({
  contentId: z.string().uuid(),
  parentProblemId: z.string().uuid().optional(),
  summaryMd: z.string().optional(),
});
export type IdeaDetailsInsert = z.infer<typeof IdeaDetailsInsertSchema>;

export const IdeaDetailsSelectSchema = IdeaDetailsInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type IdeaDetailsSelect = z.infer<typeof IdeaDetailsSelectSchema>;

// ---------------------------------------------------------------------------
// solution_blueprint_details
// ---------------------------------------------------------------------------
export const SolutionBlueprintDetailsInsertSchema = z.object({
  contentId: z.string().uuid(),
  methodologyMd: z.string().optional(),
  materialsRequired: z.array(z.string()).default([]),
  estimatedDurationDays: z.number().int().min(0).optional(),
  estimatedCostInrMin: z.number().min(0).optional(),
  estimatedCostInrMax: z.number().min(0).optional(),
  estimatedVolunteersMin: z.number().int().min(0).optional(),
  workflowState: SolutionWorkflowStateEnum.default('draft'),
  beneficiaryValidationStatus: BeneficiaryValidationStatusEnum.default('pending'),
  submittedForReviewAt: z.date().optional(),
  verifiedBy: z.string().uuid().optional(),
  verifiedAt: z.date().optional(),
  verificationNotes: z.string().optional(),
  rejectedAt: z.date().optional(),
  rejectedReason: z.string().optional(),
  inspiredByContentId: z.string().uuid().optional(),
});
export type SolutionBlueprintDetailsInsert = z.infer<typeof SolutionBlueprintDetailsInsertSchema>;

export const SolutionBlueprintDetailsSelectSchema = SolutionBlueprintDetailsInsertSchema.extend({
  adoptedCount: z.number().int().default(0),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type SolutionBlueprintDetailsSelect = z.infer<typeof SolutionBlueprintDetailsSelectSchema>;

// ---------------------------------------------------------------------------
// story_details
// ---------------------------------------------------------------------------
// User-facing create schema (server fills content_id, author_id, slug)
export const createStoryInput = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(200, 'Title is too long'),
  bodyMd: z
    .string()
    .min(50, 'Story must be at least 50 characters')
    .max(50000, 'Story is too long'),
  kind: StoryKindEnum,
  localityId: z.string().uuid().optional().or(z.literal('')),
  categoryId: z.string().uuid().optional().or(z.literal('')),
});
export type CreateStoryInput = z.infer<typeof createStoryInput>;

// Admin moderation action
export const moderateStoryInput = z.object({
  contentId: z.string().uuid(),
  toState: z.enum(['visible', 'hidden']),
  reason: z.string().max(500).optional(),
});
export type ModerateStoryInput = z.infer<typeof moderateStoryInput>;

export const StoryDetailsInsertSchema = z.object({
  contentId: z.string().uuid(),
  kind: StoryKindEnum.default('success'),
  actionCircleId: z.string().uuid().optional(),
  problemContentId: z.string().uuid().optional(),
  metrics: z.record(z.unknown()).default({}),
  capturedAt: z.date().optional(),
  isFinal: z.boolean().default(false),
});
export type StoryDetailsInsert = z.infer<typeof StoryDetailsInsertSchema>;

export const StoryDetailsSelectSchema = StoryDetailsInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type StoryDetailsSelect = z.infer<typeof StoryDetailsSelectSchema>;

// ---------------------------------------------------------------------------
// inspiration_details
// ---------------------------------------------------------------------------
export const InspirationDetailsInsertSchema = z.object({
  contentId: z.string().uuid(),
  sourceUrl: z.string().url().optional(),
  sourcePlatform: InspirationPlatformEnum.optional(),
  sourceCreatorHandle: z.string().max(200).optional(),
  sourceLanguage: z.string().max(20).optional(),
  sourceThumbnailBucket: z.string().optional(),
  sourceThumbnailKey: z.string().optional(),
  sourceThumbnailVisibility: StorageVisibilityEnum.optional(),
  inspiresSolutionId: z.string().uuid().optional(),
  workflowState: InspirationWorkflowStateEnum.default('draft'),
  verifiedBy: z.string().uuid().optional(),
  verifiedAt: z.date().optional(),
});
export type InspirationDetailsInsert = z.infer<typeof InspirationDetailsInsertSchema>;

export const InspirationDetailsSelectSchema = InspirationDetailsInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type InspirationDetailsSelect = z.infer<typeof InspirationDetailsSelectSchema>;

// ---------------------------------------------------------------------------
// content_duplicate_suggestions
// ---------------------------------------------------------------------------
export const ContentDuplicateSuggestionInsertSchema = z.object({
  id: z.string().uuid().optional(),
  contentId: z.string().uuid(),
  suggestedCanonicalId: z.string().uuid(),
  score: z.number().min(0).max(1).optional(),
  source: DuplicateSuggestionSourceEnum.default('heuristic'),
  status: DuplicateSuggestionStatusEnum.default('open'),
  suggestedBy: z.string().uuid().optional(),
});
export type ContentDuplicateSuggestionInsert = z.infer<
  typeof ContentDuplicateSuggestionInsertSchema
>;

export const ContentDuplicateSuggestionSelectSchema = ContentDuplicateSuggestionInsertSchema.extend(
  {
    id: z.string().uuid(),
    createdAt: z.date(),
    updatedAt: z.date(),
  },
);
export type ContentDuplicateSuggestionSelect = z.infer<
  typeof ContentDuplicateSuggestionSelectSchema
>;

// ---------------------------------------------------------------------------
// content_features
// ---------------------------------------------------------------------------
export const ContentFeatureInsertSchema = z.object({
  id: z.string().uuid().optional(),
  contentId: z.string().uuid(),
  scope: ContentFeatureScopeEnum,
  scopeValue: z.string().max(200).optional(),
  priority: z.number().int().default(0),
  startsAt: z.date().optional(),
  endsAt: z.date().optional(),
  featuredBy: z.string().uuid(),
});
export type ContentFeatureInsert = z.infer<typeof ContentFeatureInsertSchema>;

export const ContentFeatureSelectSchema = ContentFeatureInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type ContentFeatureSelect = z.infer<typeof ContentFeatureSelectSchema>;

// ---------------------------------------------------------------------------
// retrospectives
// ---------------------------------------------------------------------------
export const RetrospectiveInsertSchema = z.object({
  id: z.string().uuid().optional(),
  entityType: RetrospectiveEntityTypeEnum,
  entityId: z.string().uuid(),
  outcome: RetrospectiveOutcomeEnum,
  bodyMd: z.string().optional(),
  metrics: z.record(z.unknown()).default({}),
  authoredBy: z.string().uuid(),
  authoredAt: z.date().optional(),
});
export type RetrospectiveInsert = z.infer<typeof RetrospectiveInsertSchema>;

export const RetrospectiveSelectSchema = RetrospectiveInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type RetrospectiveSelect = z.infer<typeof RetrospectiveSelectSchema>;
