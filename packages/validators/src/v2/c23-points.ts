/**
 * v2 Validators · Cluster 23 · Points, Claims & Membership Add-ons
 */
import { z } from 'zod';

export const InsertPointsLedgerSchema = z.object({
  profileId: z.string().uuid(),
  delta: z
    .number()
    .int()
    .refine((v) => v !== 0, 'delta must be non-zero'),
  balanceAfter: z.number().int(),
  reason: z.string().min(1).max(256),
  sourceType: z.string().min(1).max(64).optional(),
  sourceId: z.string().uuid().optional(),
  awardedBy: z.string().uuid().optional(),
  expiresAt: z.string().datetime().optional(),
});

export type InsertPointsLedger = z.infer<typeof InsertPointsLedgerSchema>;

export const ClaimKindEnum = z.enum([
  'seva_hours',
  'mission_contribution',
  'community_event',
  'training',
  'mentoring',
  'other',
]);

export const ClaimStatusEnum = z.enum(['pending', 'approved', 'rejected', 'needs_more_info']);

export const InsertClaimSchema = z.object({
  claimantId: z.string().uuid(),
  kind: ClaimKindEnum,
  entityType: z.string().min(1).max(64).optional(),
  entityId: z.string().uuid().optional(),
  description: z.string().min(10).max(4000),
  evidenceUrl: z.string().url().max(2048).optional(),
  pointsRequested: z.number().int().min(0).optional(),
  status: ClaimStatusEnum.default('pending'),
});

export type InsertClaim = z.infer<typeof InsertClaimSchema>;

export const AddonKindEnum = z.enum([
  'extra_storage',
  'verified_badge_boost',
  'premium_analytics',
  'priority_support',
  'custom_domain',
]);

export const InsertMembershipAddonSchema = z.object({
  profileId: z.string().uuid(),
  addonKind: AddonKindEnum,
  pricePaise: z.number().int().min(0),
  expiresAt: z.string().datetime().optional(),
  transactionId: z.string().uuid().optional(),
  status: z.enum(['active', 'expired', 'cancelled']).default('active'),
});

export type InsertMembershipAddon = z.infer<typeof InsertMembershipAddonSchema>;
