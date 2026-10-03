/**
 * v2 Schema · Cluster 11 · Certificates (shared registry)
 * Tables: certificates
 * (Samaj Vikas tables: on-ship [fwd])
 */
import { pgTable, uuid, text, timestamp, index } from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// certificates — uniform, kind-discriminated certificate registry
// ---------------------------------------------------------------------------
export const certificates = pgTable(
  'certificates',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: text('kind').notNull(),
    subjectType: text('subject_type').notNull().default('profile'),
    subjectId: uuid('subject_id').notNull(),
    sourceType: text('source_type'),
    sourceId: uuid('source_id'),
    serial: text('serial').unique().notNull(),
    pdfBucket: text('pdf_bucket'),
    pdfKey: text('pdf_key'),
    pdfVisibility: text('pdf_visibility'),
    pdfSha256: text('pdf_sha256'),
    verifyCode: text('verify_code').unique().notNull(),
    issuedAt: tstz('issued_at').defaultNow().notNull(),
    expiresAt: tstz('expires_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // No updated_at — immutable after issue (revoke = new row)
  },
  (t) => ({
    idxVerifyCode: index('certificates_verify_code_idx').on(t.verifyCode),
    idxSerial: index('certificates_serial_idx').on(t.serial),
    idxSubject: index('certificates_subject_idx').on(t.subjectType, t.subjectId),
  }),
);

export type Certificate = typeof certificates.$inferSelect;
export type NewCertificate = typeof certificates.$inferInsert;
