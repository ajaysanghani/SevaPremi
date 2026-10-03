import {
  pgTable,
  uuid,
  text,
  timestamp,
  date,
  boolean,
  integer,
  jsonb,
  primaryKey,
  index,
  customType,
} from 'drizzle-orm/pg-core';
import { localities } from './posts';

const citext = customType<{ data: string; driverData: string }>({
  dataType: () => 'citext',
});

export const profiles = pgTable('profiles', {
  id: uuid('id').primaryKey().notNull(),
  username: citext('username').notNull().unique(),
  displayName: text('display_name'),
  avatarUrl: text('avatar_url'),
  personas: text('personas').array().notNull().default([]),
  defaultPersona: text('default_persona'),
  // Deeper "profile content is visible to others" flag (added in v2 migration,
  // default true). Gates profiles_i18n reads. Distinct from
  // user_preferences.privacy_searchable, which controls /members listing.
  isPublic: boolean('is_public').notNull().default(true),
  referralCode: text('referral_code'),
  primaryLocalityId: uuid('primary_locality_id').references(() => localities.id, {
    onDelete: 'set null',
  }),
  tourCompletedAt: timestamp('tour_completed_at', { withTimezone: true }),
  usernameChangedAt: timestamp('username_changed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;

// P3.13 Slice 6 (ADR 015) — opt-in member facets in ONE table: expert / innovator
// role facets + the 'purpose' content facet (P4 Slice D, ADR 018 — never persona-fed).
// (profile_id, facet_kind) PK; typed envelope + data jsonb (Zod discriminated union).
export const profileFacets = pgTable(
  'profile_facets',
  {
    profileId: uuid('profile_id').notNull(),
    facetKind: text('facet_kind').notNull(),
    status: text('status').notNull().default('draft'),
    featured: boolean('featured').notNull().default(false),
    headline: text('headline'),
    summaryMd: text('summary_md'),
    tags: text('tags').array().notNull().default([]),
    links: jsonb('links').notNull().default({}),
    data: jsonb('data').notNull().default({}),
    sortPosition: integer('sort_position').notNull().default(0),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.profileId, t.facetKind] }),
    idxKind: index('profile_facets_kind_status_featured_idx').on(t.facetKind, t.status, t.featured),
  }),
);

export type ProfileFacet = typeof profileFacets.$inferSelect;
export type NewProfileFacet = typeof profileFacets.$inferInsert;

// P4 Slice G (ADR 019) — per-item "opportunities sought" asks, one row per
// (profile_id, seeking_kind). Publicly readable only when visibility='public'
// AND status='active' (RLS); privacy-first default. Never persona-fed (ADR 008).
export const memberOpportunities = pgTable(
  'member_opportunities',
  {
    profileId: uuid('profile_id').notNull(),
    seekingKind: text('seeking_kind').notNull(),
    description: text('description').notNull(),
    status: text('status').notNull().default('active'),
    visibility: text('visibility').notNull().default('private'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.profileId, t.seekingKind] }),
  }),
);

export type MemberOpportunity = typeof memberOpportunities.$inferSelect;
export type NewMemberOpportunity = typeof memberOpportunities.$inferInsert;

// P4 Slice H (ADR 020) — self-curated portfolio items, many rows per
// (profile_id, kind), addressed by their own uuid. Publicly readable only
// when visibility='public' (RLS); privacy-first default; capped at 20 per
// profile by a BEFORE INSERT trigger. Never persona-fed (ADR 008).
export const portfolioItems = pgTable('portfolio_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  profileId: uuid('profile_id').notNull(),
  kind: text('kind').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  url: text('url'),
  happenedOn: date('happened_on'),
  visibility: text('visibility').notNull().default('private'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export type PortfolioItem = typeof portfolioItems.$inferSelect;
export type NewPortfolioItem = typeof portfolioItems.$inferInsert;
