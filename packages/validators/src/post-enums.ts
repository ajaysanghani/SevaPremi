export const PROBLEM_CATEGORIES = [
  'waste',
  'water',
  'sanitation',
  'health',
  'education',
  'public_safety',
  'transport',
  'energy',
  'housing',
  'livelihood',
  'environment',
  'women_safety',
  'child_welfare',
  'governance',
  'other',
] as const;

export type ProblemCategory = (typeof PROBLEM_CATEGORIES)[number];

export const TAG_VOCABULARY = [
  'urban',
  'rural',
  'health',
  'water',
  'waste',
  'education',
  'women',
  'children',
  'infra',
  'gov-gap',
  'tourism',
  'air',
] as const;

export type TagVocabulary = (typeof TAG_VOCABULARY)[number];

export const POST_TYPES = [
  'problem',
  'idea',
  'inspiration',
  'story',
  'solution_blueprint',
] as const;
export type PostType = (typeof POST_TYPES)[number];

export const POST_VISIBILITIES = ['public', 'unlisted', 'private'] as const;
export type PostVisibility = (typeof POST_VISIBILITIES)[number];

export const POST_MODERATION_STATUSES = ['visible', 'under_review', 'hidden', 'removed'] as const;
export type PostModerationStatus = (typeof POST_MODERATION_STATUSES)[number];

export const PROBLEM_STATUSES = [
  'reported',
  'acknowledged',
  'in_progress',
  'resolved',
  'archived',
] as const;
export type ProblemStatus = (typeof PROBLEM_STATUSES)[number];

export const SOURCE_MODALITIES = ['text', 'voice', 'image_ocr'] as const;
export type SourceModality = (typeof SOURCE_MODALITIES)[number];

export const FLAG_REASONS = [
  'spam',
  'abuse',
  'misinformation',
  'off_topic',
  'duplicate',
  'illegal',
  'other',
] as const;
export type FlagReason = (typeof FLAG_REASONS)[number];

export const REACTION_KINDS = ['like', 'verify', 'save', 'share'] as const;
export type ReactionKind = (typeof REACTION_KINDS)[number];

export const MODERATION_ACTIONS = [
  'hide',
  'unhide',
  'remove',
  'restore',
  'feature',
  'unfeature',
  'warn_author',
  'adopt_editorial',
] as const;
export type ModerationAction = (typeof MODERATION_ACTIONS)[number];

export const MODERATOR_ROLES = [
  'super_admin',
  'content_admin',
  'moderator',
  'limits_admin',
  'saathi_admin', // P2.7.2 (migration 20260509000010)
  'verifier', // P2.5 PR 1 (migration 20260512000010)
] as const;
export type ModeratorRole = (typeof MODERATOR_ROLES)[number];

export const USER_TIERS = [
  'anon',
  'member_free',
  'member_paid',
  'trusted',
  'moderator',
  'content_admin',
  'super_admin',
] as const;
export type UserTier = (typeof USER_TIERS)[number];
