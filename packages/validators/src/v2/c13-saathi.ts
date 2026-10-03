/**
 * v2 Validators · Cluster 13 · Saathi field network
 */
import { z } from 'zod';

export const SaathiRoleEnum = z.enum([
  'saathi',
  'senior_saathi',
  'master_saathi',
  'cluster_saathi',
]);

export const SaathiScopeLayerEnum = z.enum(['village', 'ward', 'block', 'taluk', 'district']);

export const CustodyKindEnum = z.enum(['primary', 'secondary', 'interim']);

export const InsertSaathiAssignmentSchema = z.object({
  profileId: z.string().uuid(),
  localityId: z.string().uuid(),
  scopeLayer: SaathiScopeLayerEnum,
  role: SaathiRoleEnum,
  custodyKind: CustodyKindEnum.optional(),
  solutionCategoryId: z.string().uuid().optional(),
  termStart: z.string().optional(),
  termEnd: z.string().optional(),
  endorsedBy: z.string().uuid().optional(),
  status: z.enum(['active', 'inactive', 'suspended']).default('active'),
});

export type InsertSaathiAssignment = z.infer<typeof InsertSaathiAssignmentSchema>;

export const SevaHoursKindEnum = z.enum([
  'training',
  'field_visit',
  'community_event',
  'mentoring',
  'admin',
  'other',
]);

export const InsertSevaHoursLedgerSchema = z.object({
  profileId: z.string().uuid(),
  kind: SevaHoursKindEnum,
  hoursEarned: z.string().regex(/^\d{1,6}(\.\d{1,2})?$/, 'Invalid hours format'),
  sourceEntityType: z.string().min(1).max(64).optional(),
  sourceEntityId: z.string().uuid().optional(),
  earnedAt: z.string().datetime().optional(),
  verifiedBy: z.string().uuid().optional(),
  redemptionId: z.string().uuid().optional(),
  status: z.enum(['pending', 'verified', 'rejected', 'redeemed']).default('pending'),
});

export type InsertSevaHoursLedger = z.infer<typeof InsertSevaHoursLedgerSchema>;
