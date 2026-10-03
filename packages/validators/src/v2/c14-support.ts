/**
 * v2 Validators · Cluster 14 · Support & Grievance
 */
import { z } from 'zod';

export const SupportTicketKindEnum = z.enum([
  'bug_report',
  'feature_request',
  'account',
  'content_dispute',
  'moderation_appeal',
  'other',
]);

export const SupportTicketPriorityEnum = z.enum(['low', 'normal', 'high', 'critical']);

export const SupportTicketStatusEnum = z.enum([
  'open',
  'in_progress',
  'waiting_reporter',
  'resolved',
  'closed',
]);

export const InsertSupportTicketSchema = z.object({
  reporterId: z.string().uuid(),
  kind: SupportTicketKindEnum,
  subject: z.string().min(3).max(256),
  body: z.string().min(10).max(8000),
  entityType: z.string().min(1).max(64).optional(),
  entityId: z.string().uuid().optional(),
  priority: SupportTicketPriorityEnum.default('normal'),
  status: SupportTicketStatusEnum.default('open'),
  assignedTo: z.string().uuid().optional(),
});

export type InsertSupportTicket = z.infer<typeof InsertSupportTicketSchema>;

export const InsertSupportTicketMessageSchema = z.object({
  ticketId: z.string().uuid(),
  authorId: z.string().uuid(),
  body: z.string().min(1).max(8000),
  isInternal: z.boolean().default(false),
});

export type InsertSupportTicketMessage = z.infer<typeof InsertSupportTicketMessageSchema>;
