/**
 * v2 Schema · Cluster 7 · Stakeholders
 * Tables: stakeholders (extended; absorbs organizations per E1),
 *         entity_stakeholders (polymorphic M:N; E3),
 *         stakeholder_branches (org branches with title + lat/lng)
 * (government_schemes, content_schemes, office_holders: on-ship [fwd])
 */
import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  doublePrecision,
  jsonb,
  primaryKey,
  index,
} from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// stakeholders — unified non-person actor directory (EXTEND + absorbs organizations)
// ---------------------------------------------------------------------------
export const stakeholders = pgTable(
  'stakeholders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    kind: text('kind').notNull().default('other'),
    jurisdictionLayer: text('jurisdiction_layer'),
    jurisdictionValue: text('jurisdiction_value'),
    crossBorder: boolean('cross_border').notNull().default(false),
    pincode: text('pincode'),
    district: text('district'),
    state: text('state'),
    website: text('website'),
    description: text('description'),
    localityId: uuid('locality_id'),
    isAccount: boolean('is_account').notNull().default(false),
    flags: jsonb('flags').default({}).notNull(),
    onboardingStatus: text('onboarding_status'),
    // legacy category A–J mirror (D5 hybrid — also tagged via entity_tags)
    category: text('category'),
    primaryLever: text('primary_lever'),
    mandateSummary: text('mandate_summary'),
    citizenGrievanceChannel: text('citizen_grievance_channel'),
    keyPrograms: jsonb('key_programs').default([]).notNull(),
    // PII columns — must go through stakeholders_safe view for editorial reads
    contactEmail: text('contact_email'),
    contactPhone: text('contact_phone'),
    logoBucket: text('logo_bucket'),
    logoKey: text('logo_key'),
    logoVisibility: text('logo_visibility'),
    stateCode: text('state_code'),
    citySlug: text('city_slug'),
    source: text('source'),
    verified: boolean('verified').notNull().default(false),
    verifiedBy: uuid('verified_by'),
    verifiedAt: tstz('verified_at'),
    lastVerifiedYear: text('last_verified_year'),
    createdBy: uuid('created_by'),
    deletedAt: tstz('deleted_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxNameJurisdiction: index('stakeholders_name_jurisdiction_idx').on(
      t.name,
      t.jurisdictionLayer,
      t.jurisdictionValue,
    ),
    idxLocality: index('stakeholders_locality_idx').on(t.localityId),
    idxKind: index('stakeholders_kind_idx').on(t.kind),
    idxVerified: index('stakeholders_verified_idx').on(t.verified),
  }),
);

export type Stakeholder = typeof stakeholders.$inferSelect;
export type NewStakeholder = typeof stakeholders.$inferInsert;

// ---------------------------------------------------------------------------
// entity_stakeholders — polymorphic M:N (GENERALISE ← content_stakeholders / problem_stakeholders; E3)
// ---------------------------------------------------------------------------
export const entityStakeholders = pgTable(
  'entity_stakeholders',
  {
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    stakeholderId: uuid('stakeholder_id').notNull(),
    relation: text('relation').notNull().default('responsible'),
    addedBy: uuid('added_by').notNull(),
    addedAt: tstz('added_at').defaultNow().notNull(),
    notifiedAt: tstz('notified_at'),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.entityType, t.entityId, t.stakeholderId, t.relation] }),
    idxEntity: index('entity_stakeholders_entity_idx').on(t.entityType, t.entityId),
    idxStakeholder: index('entity_stakeholders_stakeholder_idx').on(t.stakeholderId),
  }),
);

export type EntityStakeholder = typeof entityStakeholders.$inferSelect;
export type NewEntityStakeholder = typeof entityStakeholders.$inferInsert;

// ---------------------------------------------------------------------------
// stakeholder_branches — branches/locations of a SevaOrganization
// ---------------------------------------------------------------------------
export const stakeholderBranches = pgTable(
  'stakeholder_branches',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    stakeholderId: uuid('stakeholder_id').notNull(),
    title: text('title').notNull(),
    lat: doublePrecision('lat'),
    lng: doublePrecision('lng'),
    localityId: uuid('locality_id'),
    isHeadquarters: boolean('is_headquarters').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    metadata: jsonb('metadata').default({}).notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxStakeholder: index('stakeholder_branches_stakeholder_idx').on(t.stakeholderId, t.sortOrder),
  }),
);

export type StakeholderBranch = typeof stakeholderBranches.$inferSelect;
export type NewStakeholderBranch = typeof stakeholderBranches.$inferInsert;
