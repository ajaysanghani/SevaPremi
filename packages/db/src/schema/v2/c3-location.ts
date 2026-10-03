/**
 * v2 Schema · Cluster 3 · Location
 * Tables: localities (extended), localities_i18n, locality_disambiguations,
 *         planning_regions, locality_planning_regions, profile_places
 * (locality_relations and locality_saturation_metrics are on-ship)
 */
import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  smallint,
  integer,
  doublePrecision,
  jsonb,
  primaryKey,
  index,
  customType,
} from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// geography custom type (PostGIS)
const geography = customType<{ data: string; driverData: string }>({
  dataType: () => 'geography',
});

// ---------------------------------------------------------------------------
// localities — RENAME/EXTEND; layer replaces type; full v2 column set
// ---------------------------------------------------------------------------
export const localities = pgTable(
  'localities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull(),
    layer: text('layer').notNull(),
    parentId: uuid('parent_id'),
    // path is trigger-built (denormalised ancestry)
    path: text('path').array().default([]).notNull(),
    canonicalUrlPath: text('canonical_url_path').unique(),
    lgdCode: text('lgd_code').unique(),
    aliases: text('aliases').array().default([]).notNull(),
    pincodes: text('pincodes').array().default([]).notNull(),
    name: text('name').notNull(),
    nameLocal: text('name_local'),
    // geography columns stored as text by Drizzle; PostGIS handles them
    center: geography('center'),
    boundary: geography('boundary'),
    osmAdminLevel: smallint('osm_admin_level'),
    archetype: text('archetype'),
    isEmergentSite: boolean('is_emergent_site').default(false).notNull(),
    metadata: jsonb('metadata').default({}).notNull(),
    // P3.3 (ADR 009 D2): member-add provenance. source 'editorial' | 'member'.
    createdBy: uuid('created_by'),
    source: text('source').notNull().default('editorial'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxParentSlug: index('localities_parent_slug_idx').on(t.parentId, t.slug),
    idxLayer: index('localities_layer_idx').on(t.layer),
  }),
);

export type Locality = typeof localities.$inferSelect;
export type NewLocality = typeof localities.$inferInsert;

// ---------------------------------------------------------------------------
// localities_i18n — display names per locale
// ---------------------------------------------------------------------------
export const localitiesI18n = pgTable(
  'localities_i18n',
  {
    localityId: uuid('locality_id').notNull(),
    locale: text('locale').notNull(),
    name: text('name').notNull(),
    source: text('source').notNull().default('human'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.localityId, t.locale] }),
  }),
);

export type LocalityI18n = typeof localitiesI18n.$inferSelect;
export type NewLocalityI18n = typeof localitiesI18n.$inferInsert;

// ---------------------------------------------------------------------------
// locality_disambiguations — bare-slug → canonical resolution (ADR 002)
// ---------------------------------------------------------------------------
export const localityDisambiguations = pgTable('locality_disambiguations', {
  shortSlug: text('short_slug').primaryKey().notNull(),
  resolution: text('resolution').notNull(),
  canonicalPath: text('canonical_path'),
  candidatesJsonb: jsonb('candidates_jsonb').default([]).notNull(),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type LocalityDisambiguation = typeof localityDisambiguations.$inferSelect;
export type NewLocalityDisambiguation = typeof localityDisambiguations.$inferInsert;

// ---------------------------------------------------------------------------
// planning_regions — NCR/MMR/metro statutory overlays (ADR 005)
// ---------------------------------------------------------------------------
export const planningRegions = pgTable('planning_regions', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').unique().notNull(),
  name: text('name').notNull(),
  authority: text('authority'),
  establishedAt: text('established_at'), // date stored as text for portability
  // geom stored as text; PostGIS handles multipolygon
  geom: geography('geom'),
  primaryStateId: uuid('primary_state_id'),
  crossBorder: boolean('cross_border').default(false).notNull(),
  metadata: jsonb('metadata').default({}).notNull(),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type PlanningRegion = typeof planningRegions.$inferSelect;
export type NewPlanningRegion = typeof planningRegions.$inferInsert;

// ---------------------------------------------------------------------------
// locality_planning_regions — M:N (ADR 005)
// ---------------------------------------------------------------------------
export const localityPlanningRegions = pgTable(
  'locality_planning_regions',
  {
    localityId: uuid('locality_id').notNull(),
    planningRegionId: uuid('planning_region_id').notNull(),
    inclusion: text('inclusion').notNull().default('full'),
    createdAt: tstz('created_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.localityId, t.planningRegionId] }),
    idxRegion: index('locality_planning_regions_region_idx').on(t.planningRegionId),
  }),
);

export type LocalityPlanningRegion = typeof localityPlanningRegions.$inferSelect;
export type NewLocalityPlanningRegion = typeof localityPlanningRegions.$inferInsert;

// ---------------------------------------------------------------------------
// profile_places — per-profile saved locations (home/work/native/vacation/...)
// lat/lng are precise_geo PII (HR10); public reads go through profile_places_safe
// ---------------------------------------------------------------------------
export const profilePlaces = pgTable(
  'profile_places',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id').notNull(),
    kind: text('kind').notNull().default('other'),
    title: text('title').notNull(),
    lat: doublePrecision('lat'),
    lng: doublePrecision('lng'),
    localityId: uuid('locality_id'),
    isPrimary: boolean('is_primary').notNull().default(false),
    isPublic: boolean('is_public').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    metadata: jsonb('metadata').default({}).notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxProfile: index('profile_places_profile_idx').on(t.profileId, t.sortOrder),
  }),
);

export type ProfilePlace = typeof profilePlaces.$inferSelect;
export type NewProfilePlace = typeof profilePlaces.$inferInsert;
