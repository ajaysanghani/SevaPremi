import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  boolean,
  date,
  customType,
  index,
} from 'drizzle-orm/pg-core';
import { profiles } from './identity';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// Postgres `bytea` for pgsodium-encrypted blobs. Drizzle has no native bytea
// type today; the customType keeps the column shape correct in migrations
// and gives us a Buffer in TS-land.
const bytea = customType<{ data: Buffer; default: false }>({
  dataType() {
    return 'bytea';
  },
});

export const saathiInterestSignals = pgTable(
  'saathi_interest_signals',
  {
    id: uuid('id').primaryKey().defaultRandom(),

    name: text('name').notNull(),
    phone: text('phone').notNull(),
    email: text('email'),

    localityText: text('locality_text').notNull(),
    age: integer('age'),
    languages: text('languages').array().notNull().default([]),

    whyText: text('why_text'),
    pastCommunityWorkText: text('past_community_work_text'),

    time3To6MonthsConfirmed: boolean('time_3_to_6_months_confirmed').notNull().default(false),
    noPoliticalRoleConfirmed: boolean('no_political_role_confirmed').notNull().default(false),
    charterReadConfirmed: boolean('charter_read_confirmed').notNull().default(false),

    source: text('source').notNull().default('landing_page'),
    referrerUrl: text('referrer_url'),
    utmSource: text('utm_source'),
    utmCampaign: text('utm_campaign'),

    userId: uuid('user_id').references(() => profiles.id, { onDelete: 'set null' }),

    createdAt: tstz('created_at').defaultNow().notNull(),
  },
  (t) => [index('sis_created_idx').on(t.createdAt.desc()), index('sis_user_idx').on(t.userId)],
);

export type SaathiInterestSignal = typeof saathiInterestSignals.$inferSelect;
export type NewSaathiInterestSignal = typeof saathiInterestSignals.$inferInsert;

// =============================================================================
// saathi_applications — full Fellowship application (P2.7.2 PR 1).
// PII columns are noted inline; RLS in
// supabase/migrations/20260509000010_saathi_applications.sql
// =============================================================================
export const SAATHI_APPLICATION_STATUSES = [
  'submitted',
  'under_review',
  'approved',
  'rejected',
  'withdrawn',
  'completion_requested',
  'completed',
  'expired',
] as const;
export type SaathiApplicationStatus = (typeof SAATHI_APPLICATION_STATUSES)[number];

export const saathiApplications = pgTable(
  'saathi_applications',
  {
    id: uuid('id').primaryKey().defaultRandom(),

    applicantUserId: uuid('applicant_user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    sourceSignalId: uuid('source_signal_id').references(() => saathiInterestSignals.id, {
      onDelete: 'set null',
    }),

    // Identity (PII)
    legalFullName: text('legal_full_name').notNull(),
    phone: text('phone').notNull(),
    email: text('email').notNull(),
    dateOfBirth: date('date_of_birth'),

    // Aadhaar (PII — last4 plain, full encrypted bytea, scan in private bucket)
    aadhaarLast4: text('aadhaar_last4').notNull(),
    aadhaarFullEncrypted: bytea('aadhaar_full_encrypted'),
    aadhaarCardImagePath: text('aadhaar_card_image_path').notNull(),

    photoPath: text('photo_path').notNull(),
    videoIntroUrl: text('video_intro_url').notNull(),

    // Fellowship terms
    proposedDurationMonths: integer('proposed_duration_months').notNull(),
    proposedHoursPerWeek: integer('proposed_hours_per_week').notNull(),
    approvedDurationMonths: integer('approved_duration_months'),
    approvedHoursPerWeek: integer('approved_hours_per_week'),

    keySkills: text('key_skills').array().notNull().default([]),
    localityText: text('locality_text').notNull(),
    whyText: text('why_text').notNull(),
    pastCommunityWorkText: text('past_community_work_text'),

    charterReadConfirmed: boolean('charter_read_confirmed').notNull(),
    noPoliticalRoleConfirmed: boolean('no_political_role_confirmed').notNull(),
    age18PlusConfirmed: boolean('age_18_plus_confirmed').notNull(),

    status: text('status').notNull().default('submitted').$type<SaathiApplicationStatus>(),

    mentorUserId: uuid('mentor_user_id').references(() => profiles.id, { onDelete: 'set null' }),
    approvedAt: tstz('approved_at'),
    approvedBy: uuid('approved_by').references(() => profiles.id, { onDelete: 'set null' }),
    rejectedAt: tstz('rejected_at'),
    rejectedBy: uuid('rejected_by').references(() => profiles.id, { onDelete: 'set null' }),
    rejectionReason: text('rejection_reason'),

    offerLetterPath: text('offer_letter_path'),
    offerLetterSha256: text('offer_letter_sha256'),
    offerLetterGeneratedAt: tstz('offer_letter_generated_at'),
    offerLetterAcknowledgedAt: tstz('offer_letter_acknowledged_at'),

    completionRequestedAt: tstz('completion_requested_at'),
    completionApprovedAt: tstz('completion_approved_at'),
    completionCertificatePath: text('completion_certificate_path'),
    completionCertificateSha256: text('completion_certificate_sha256'),
    completionCertificateId: text('completion_certificate_id').unique(),
    hoursLogged: integer('hours_logged').notNull().default(0),

    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => [
    index('idx_sa_applicant').on(t.applicantUserId),
    index('idx_sa_status_created').on(t.status, t.createdAt.desc()),
    index('idx_sa_mentor').on(t.mentorUserId),
    index('idx_sa_source_signal').on(t.sourceSignalId),
    // NOTE: a partial unique index `idx_sa_one_active_per_user` exists in the
    // hand-written migration. It cannot be modelled cleanly in Drizzle today
    // (no `.where()` clause) — kept SQL-only on purpose.
  ],
);

export type SaathiApplication = typeof saathiApplications.$inferSelect;
export type NewSaathiApplication = typeof saathiApplications.$inferInsert;
