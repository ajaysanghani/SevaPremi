/**
 * v2 Validators · Cluster 7 · Stakeholders
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const StakeholderKindEnum = z.enum([
  'govt_body',
  'ngo',
  'rwa',
  'individual',
  'media',
  'corporate',
  'school',
  'family',
  'office',
  'other',
]);
export type StakeholderKind = z.infer<typeof StakeholderKindEnum>;

export const StakeholderPrimaryLeverEnum = z.enum([
  'regulate',
  'fund',
  'implement',
  'advocate',
  'monitor',
  'service_delivery',
]);
export type StakeholderPrimaryLever = z.infer<typeof StakeholderPrimaryLeverEnum>;

export const EntityStakeholderEntityTypeEnum = z.enum(['content', 'action_circle']);
export type EntityStakeholderEntityType = z.infer<typeof EntityStakeholderEntityTypeEnum>;

export const EntityStakeholderRelationEnum = z.enum([
  'responsible',
  'contributor',
  'affected',
  'supporter',
  'funder',
]);
export type EntityStakeholderRelation = z.infer<typeof EntityStakeholderRelationEnum>;

const StorageVisibilityEnum = z.enum(['public', 'private', 'pii']);

// ---------------------------------------------------------------------------
// stakeholders
// ---------------------------------------------------------------------------
export const StakeholderInsertSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().min(1).max(200),
  name: z.string().min(1).max(300),
  kind: StakeholderKindEnum.default('other'),
  jurisdictionLayer: z.string().max(50).optional(),
  jurisdictionValue: z.string().max(200).optional(),
  crossBorder: z.boolean().default(false),
  pincode: z.string().max(10).optional(),
  district: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  website: z.string().url().optional(),
  description: z.string().optional(),
  localityId: z.string().uuid().optional(),
  isAccount: z.boolean().default(false),
  flags: z.record(z.unknown()).default({}),
  onboardingStatus: z.string().max(50).optional(),
  category: z.string().max(5).optional(),
  primaryLever: StakeholderPrimaryLeverEnum.optional(),
  mandateSummary: z.string().max(2000).optional(),
  citizenGrievanceChannel: z.string().max(500).optional(),
  keyPrograms: z.array(z.unknown()).default([]),
  // PII
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().max(20).optional(),
  logoBucket: z.string().optional(),
  logoKey: z.string().optional(),
  logoVisibility: StorageVisibilityEnum.optional(),
  stateCode: z.string().max(10).optional(),
  citySlug: z.string().max(100).optional(),
  source: z.string().max(50).optional(),
  verified: z.boolean().default(false),
  verifiedBy: z.string().uuid().optional(),
  verifiedAt: z.date().optional(),
  lastVerifiedYear: z.string().max(4).optional(),
  createdBy: z.string().uuid().optional(),
});
export type StakeholderInsert = z.infer<typeof StakeholderInsertSchema>;

export const StakeholderSelectSchema = StakeholderInsertSchema.extend({
  id: z.string().uuid(),
  deletedAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type StakeholderSelect = z.infer<typeof StakeholderSelectSchema>;

// ---------------------------------------------------------------------------
// entity_stakeholders
// ---------------------------------------------------------------------------
export const EntityStakeholderInsertSchema = z.object({
  entityType: EntityStakeholderEntityTypeEnum,
  entityId: z.string().uuid(),
  stakeholderId: z.string().uuid(),
  relation: EntityStakeholderRelationEnum.default('responsible'),
  addedBy: z.string().uuid(),
  notifiedAt: z.date().optional(),
});
export type EntityStakeholderInsert = z.infer<typeof EntityStakeholderInsertSchema>;

export const EntityStakeholderSelectSchema = EntityStakeholderInsertSchema.extend({
  addedAt: z.date(),
});
export type EntityStakeholderSelect = z.infer<typeof EntityStakeholderSelectSchema>;
