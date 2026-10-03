/**
 * v2 Validators · Cluster 21 · AI, Editorial & Audit
 */
import { z } from 'zod';

export const AiSuggestionStatusEnum = z.enum(['pending', 'accepted', 'rejected', 'superseded']);

export const InsertAiSuggestionSchema = z.object({
  kind: z.string().min(1).max(64),
  entityType: z.string().min(1).max(64),
  entityId: z.string().uuid().optional(),
  proposedData: z.string().min(1),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .optional()
    .transform((v) => (v !== undefined ? v.toFixed(4) : undefined)),
  status: AiSuggestionStatusEnum.default('pending'),
  modelId: z.string().max(128).optional(),
  promptVersion: z.string().max(64).optional(),
});

export type InsertAiSuggestion = z.infer<typeof InsertAiSuggestionSchema>;

export const EditorialInboxStatusEnum = z.enum(['queued', 'in_review', 'resolved', 'dismissed']);

export const InsertEditorialInboxSchema = z.object({
  itemType: z.string().min(1).max(64),
  itemId: z.string().uuid(),
  reason: z.string().min(1).max(1000),
  priority: z.number().int().min(0).max(100).default(50),
  assignedTo: z.string().uuid().optional(),
  status: EditorialInboxStatusEnum.default('queued'),
});

export type InsertEditorialInbox = z.infer<typeof InsertEditorialInboxSchema>;

export const AiPurposeKindEnum = z.enum([
  'moderation',
  'classification',
  'summarisation',
  'screening',
  'recommendation',
  'embedding',
  'other',
]);

export const InsertAiInteractionSchema = z.object({
  sessionId: z.string().uuid().optional(),
  profileId: z.string().uuid().optional(),
  modelId: z.string().min(1).max(128),
  promptVersion: z.string().max(64).optional(),
  inputTokens: z.number().int().min(0).optional(),
  outputTokens: z.number().int().min(0).optional(),
  totalTokens: z.number().int().min(0).optional(),
  latencyMs: z.number().int().min(0).optional(),
  entityType: z.string().min(1).max(64).optional(),
  entityId: z.string().uuid().optional(),
  purposeKind: AiPurposeKindEnum,
  status: z.enum(['ok', 'error', 'timeout', 'rate_limited']).default('ok'),
  errorCode: z.string().max(64).optional(),
});

export type InsertAiInteraction = z.infer<typeof InsertAiInteractionSchema>;

export const AuditActionEnum = z.enum([
  'ai_accept',
  'ai_reject',
  'problem_stage_transition',
  'stakeholder_committed',
  'donation_referred',
  'role_granted',
  'role_revoked',
  'badge_granted',
  'badge_revoked',
  'endorsement_granted',
  'endorsement_revoked',
  'membership_activated',
  'membership_cancelled',
  'content_moderated',
  'other',
]);

export const InsertAuditLogSchema = z.object({
  entityType: z.string().min(1).max(64),
  entityId: z.string().uuid(),
  action: AuditActionEnum,
  actorId: z.string().uuid().optional(),
  actorKind: z.enum(['user', 'system', 'ai', 'service']).default('user'),
  before: z.string().optional(),
  after: z.string().optional(),
  metadata: z.string().optional(),
});

export type InsertAuditLog = z.infer<typeof InsertAuditLogSchema>;
