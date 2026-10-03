/**
 * v2 Validators · Cluster 1 · Identity & preferences
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const StakeholderMemberRoleEnum = z.enum([
  'owner',
  'admin',
  'member',
  'viewer',
  'supporter',
  'leader',
]);
export type StakeholderMemberRole = z.infer<typeof StakeholderMemberRoleEnum>;

export const NotifyDigestEnum = z.enum(['off', 'weekly', 'daily']);
export type NotifyDigest = z.infer<typeof NotifyDigestEnum>;

export const ThemeEnum = z.enum(['system', 'light', 'dark']);
export type Theme = z.infer<typeof ThemeEnum>;

export const UserFollowEntityTypeEnum = z.enum([
  'locality',
  'tag',
  'action_circle',
  'local_circle',
  'profile',
  'planning_region',
  'stakeholder',
]);
export type UserFollowEntityType = z.infer<typeof UserFollowEntityTypeEnum>;

export const DigestTierEnum = z.enum(['free', '99', '499', '999']);
export type DigestTier = z.infer<typeof DigestTierEnum>;

export const DigestStatusEnum = z.enum(['pending', 'active', 'paused', 'cancelled']);
export type DigestStatus = z.infer<typeof DigestStatusEnum>;

export const InviteScopeEnum = z.enum([
  'platform',
  'action_circle',
  'local_circle',
  'org',
  'stakeholder',
]);
export type InviteScope = z.infer<typeof InviteScopeEnum>;

export const InviteStatusEnum = z.enum(['pending', 'accepted', 'expired', 'revoked']);
export type InviteStatus = z.infer<typeof InviteStatusEnum>;

export const I18nSourceEnum = z.enum(['human', 'machine']);
export type I18nSource = z.infer<typeof I18nSourceEnum>;

// ---------------------------------------------------------------------------
// profiles_i18n
// ---------------------------------------------------------------------------
export const ProfileI18nInsertSchema = z.object({
  profileId: z.string().uuid(),
  locale: z.string().min(2).max(10),
  bio: z.string().max(2000).optional(),
  tagline: z.string().max(200).optional(),
  source: I18nSourceEnum.default('human'),
});
export type ProfileI18nInsert = z.infer<typeof ProfileI18nInsertSchema>;

export const ProfileI18nSelectSchema = ProfileI18nInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type ProfileI18nSelect = z.infer<typeof ProfileI18nSelectSchema>;

// ---------------------------------------------------------------------------
// stakeholder_members
// ---------------------------------------------------------------------------
export const StakeholderMemberInsertSchema = z.object({
  stakeholderId: z.string().uuid(),
  profileId: z.string().uuid(),
  role: StakeholderMemberRoleEnum.default('member'),
});
export type StakeholderMemberInsert = z.infer<typeof StakeholderMemberInsertSchema>;

export const StakeholderMemberSelectSchema = StakeholderMemberInsertSchema.extend({
  joinedAt: z.date(),
});
export type StakeholderMemberSelect = z.infer<typeof StakeholderMemberSelectSchema>;

// ---------------------------------------------------------------------------
// user_preferences
// ---------------------------------------------------------------------------
export const UserPreferencesInsertSchema = z.object({
  profileId: z.string().uuid(),
  notifyEmail: z.boolean().default(true),
  notifySms: z.boolean().default(false),
  notifyInapp: z.boolean().default(true),
  notifyDigest: NotifyDigestEnum.default('weekly'),
  locale: z.string().min(2).max(10).optional(),
  theme: ThemeEnum.default('system'),
  privacySearchable: z.boolean().default(true),
  privacyShowLocality: z.boolean().default(true),
  extras: z.record(z.unknown()).default({}),
});
export type UserPreferencesInsert = z.infer<typeof UserPreferencesInsertSchema>;

export const UserPreferencesSelectSchema = UserPreferencesInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type UserPreferencesSelect = z.infer<typeof UserPreferencesSelectSchema>;

// ---------------------------------------------------------------------------
// user_follows
// ---------------------------------------------------------------------------
export const UserFollowInsertSchema = z.object({
  followerId: z.string().uuid(),
  entityType: UserFollowEntityTypeEnum,
  entityId: z.string().uuid(),
});
export type UserFollowInsert = z.infer<typeof UserFollowInsertSchema>;

export const UserFollowSelectSchema = UserFollowInsertSchema.extend({
  createdAt: z.date(),
});
export type UserFollowSelect = z.infer<typeof UserFollowSelectSchema>;

// ---------------------------------------------------------------------------
// user_interests
// ---------------------------------------------------------------------------
export const UserInterestsInsertSchema = z.object({
  profileId: z.string().uuid(),
  topCategories: z.array(z.string()).default([]),
  topTags: z.array(z.string()).default([]),
  topLocalities: z.array(z.string().uuid()).default([]),
  preferredLangs: z.array(z.string()).default([]),
  readingLevel: z.string().optional(),
  optedOut: z.boolean().default(false),
  lastComputedAt: z.date().optional(),
});
export type UserInterestsInsert = z.infer<typeof UserInterestsInsertSchema>;

export const UserInterestsSelectSchema = UserInterestsInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type UserInterestsSelect = z.infer<typeof UserInterestsSelectSchema>;

// ---------------------------------------------------------------------------
// digest_subscriptions
// ---------------------------------------------------------------------------
export const DigestSubscriptionInsertSchema = z.object({
  id: z.string().uuid().optional(),
  profileId: z.string().uuid().optional(),
  email: z.string().email(),
  localityId: z.string().uuid(),
  locale: z.string().min(2).max(10).default('en'),
  tier: DigestTierEnum.default('free'),
  razorpayCustomerId: z.string().optional(),
  razorpaySubscriptionId: z.string().optional(),
  status: DigestStatusEnum.default('pending'),
  consentMarketing: z.boolean().default(false),
  unsubscribeToken: z.string().min(16),
});
export type DigestSubscriptionInsert = z.infer<typeof DigestSubscriptionInsertSchema>;

export const DigestSubscriptionSelectSchema = DigestSubscriptionInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type DigestSubscriptionSelect = z.infer<typeof DigestSubscriptionSelectSchema>;

// ---------------------------------------------------------------------------
// notifications
// ---------------------------------------------------------------------------
export const NotificationInsertSchema = z.object({
  id: z.string().uuid().optional(),
  profileId: z.string().uuid(),
  kind: z.string().min(1).max(80),
  payload: z.record(z.unknown()).default({}),
  channels: z.array(z.string()).default([]),
  readAt: z.date().optional(),
  sentAt: z.date().optional(),
});
export type NotificationInsert = z.infer<typeof NotificationInsertSchema>;

export const NotificationSelectSchema = NotificationInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
});
export type NotificationSelect = z.infer<typeof NotificationSelectSchema>;

// ---------------------------------------------------------------------------
// invites
// ---------------------------------------------------------------------------
export const InviteInsertSchema = z.object({
  id: z.string().uuid().optional(),
  inviterId: z.string().uuid(),
  token: z.string().min(16),
  targetContact: z.string().max(200).optional(),
  scope: InviteScopeEnum,
  scopeId: z.string().uuid().optional(),
  status: InviteStatusEnum.default('pending'),
  expiresAt: z.date().optional(),
});
export type InviteInsert = z.infer<typeof InviteInsertSchema>;

export const InviteSelectSchema = InviteInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type InviteSelect = z.infer<typeof InviteSelectSchema>;
