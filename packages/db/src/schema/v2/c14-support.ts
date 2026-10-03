/**
 * v2 Schema · Cluster 14 · Support & Grievance
 * Tables: support_tickets, support_ticket_messages
 */
import { pgTable, uuid, text, timestamp, index } from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// support_tickets
// ---------------------------------------------------------------------------
export const supportTickets = pgTable(
  'support_tickets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reporterId: uuid('reporter_id').notNull(),
    kind: text('kind').notNull(),
    subject: text('subject').notNull(),
    body: text('body').notNull(),
    entityType: text('entity_type'),
    entityId: uuid('entity_id'),
    priority: text('priority').notNull().default('normal'),
    status: text('status').notNull().default('open'),
    assignedTo: uuid('assigned_to'),
    resolvedAt: tstz('resolved_at'),
    closedAt: tstz('closed_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxReporter: index('support_tickets_reporter_idx').on(t.reporterId),
    idxStatus: index('support_tickets_status_idx').on(t.status),
    idxAssigned: index('support_tickets_assigned_idx').on(t.assignedTo),
  }),
);

export type SupportTicket = typeof supportTickets.$inferSelect;
export type NewSupportTicket = typeof supportTickets.$inferInsert;

// ---------------------------------------------------------------------------
// support_ticket_messages — threaded replies on a ticket
// ---------------------------------------------------------------------------
export const supportTicketMessages = pgTable(
  'support_ticket_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ticketId: uuid('ticket_id').notNull(),
    authorId: uuid('author_id').notNull(),
    body: text('body').notNull(),
    isInternal: text('is_internal').notNull().default('false'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at
  },
  (t) => ({
    idxTicket: index('support_ticket_messages_ticket_idx').on(t.ticketId),
  }),
);

export type SupportTicketMessage = typeof supportTicketMessages.$inferSelect;
export type NewSupportTicketMessage = typeof supportTicketMessages.$inferInsert;
