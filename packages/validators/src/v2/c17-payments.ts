/**
 * v2 Validators · Cluster 17 · Payments & Membership
 */
import { z } from 'zod';

export const InsertMembershipTierSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/),
  name: z.string().min(2).max(128),
  pricePaise: z.number().int().min(0),
  intervalDays: z.number().int().min(1).default(365),
  features: z.array(z.string().min(1).max(256)).default([]),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
});

export type InsertMembershipTier = z.infer<typeof InsertMembershipTierSchema>;

export const TransactionKindEnum = z.enum([
  'membership_payment',
  'refund',
  'credit',
  'debit',
  'adjustment',
]);

export const TransactionStatusEnum = z.enum([
  'pending',
  'completed',
  'failed',
  'refunded',
  'reversed',
]);

export const InsertTransactionSchema = z.object({
  walletId: z.string().uuid(),
  kind: TransactionKindEnum,
  amountPaise: z.number().int(),
  currency: z.string().length(3).default('INR'),
  balanceAfterPaise: z.number().int(),
  referenceType: z.string().min(1).max(64).optional(),
  referenceId: z.string().uuid().optional(),
  gatewayOrderId: z.string().max(256).optional(),
  gatewayPaymentId: z.string().max(256).optional(),
  status: TransactionStatusEnum.default('pending'),
  failureReason: z.string().max(1000).optional(),
});

export type InsertTransaction = z.infer<typeof InsertTransactionSchema>;

export const SubscriptionStatusEnum = z.enum([
  'active',
  'past_due',
  'cancelled',
  'expired',
  'trialling',
]);

export const InsertSubscriptionSchema = z.object({
  profileId: z.string().uuid(),
  tierId: z.string().uuid(),
  status: SubscriptionStatusEnum.default('active'),
  currentPeriodStart: z.string().datetime(),
  currentPeriodEnd: z.string().datetime(),
  gatewaySubscriptionId: z.string().max(256).optional(),
});

export type InsertSubscription = z.infer<typeof InsertSubscriptionSchema>;

export const DonationReferralStatusEnum = z.enum([
  'referred',
  'confirmed',
  'disputed',
  'cancelled',
]);

export const InsertDonationReferralSchema = z.object({
  referrerId: z.string().uuid(),
  donorId: z.string().uuid().optional(),
  ngoStakeholderId: z.string().uuid(),
  entityType: z.string().min(1).max(64).optional(),
  entityId: z.string().uuid().optional(),
  amountPaise: z.number().int().min(0).optional(),
  currency: z.string().length(3).default('INR'),
  status: DonationReferralStatusEnum.default('referred'),
  externalReceiptUrl: z.string().url().max(2048).optional(),
});

export type InsertDonationReferral = z.infer<typeof InsertDonationReferralSchema>;

export const InsertWebhookEventSchema = z.object({
  provider: z.enum(['razorpay', 'stripe', 'other']),
  eventId: z.string().min(1).max(256),
  eventType: z.string().min(1).max(128),
  payload: z.string().min(1),
  status: z.enum(['received', 'processed', 'failed', 'skipped']).default('received'),
  errorMessage: z.string().max(2000).optional(),
});

export type InsertWebhookEvent = z.infer<typeof InsertWebhookEventSchema>;
