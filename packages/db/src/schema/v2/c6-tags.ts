/**
 * v2 Schema · Cluster 6 · Tags & categories
 * Tables: tags, tags_i18n, entity_tags, categories, categories_i18n, category_meta
 */
import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  primaryKey,
  index,
} from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// tags — canonical tag registry (v2 rename of tag_registry)
// ---------------------------------------------------------------------------
export const tags = pgTable(
  'tags',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    canonicalTag: text('canonical_tag').notNull().unique(),
    aliases: text('aliases').array().notNull().default([]),
    category: text('category'),
    status: text('status').notNull().default('suggested'),
    replacesWith: text('replaces_with'),
    usageCount: integer('usage_count').notNull().default(0),
    approvedBy: uuid('approved_by'),
    approvedAt: tstz('approved_at'),
    // P3.3 (ADR 009 D2): member-add provenance. source 'editorial' | 'member'.
    createdBy: uuid('created_by'),
    source: text('source').notNull().default('editorial'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxCanonical: index('tags_canonical_idx').on(t.canonicalTag),
    idxStatus: index('tags_status_idx').on(t.status),
  }),
);

export type Tag = typeof tags.$inferSelect;
export type NewTag = typeof tags.$inferInsert;

// ---------------------------------------------------------------------------
// tags_i18n — tag display labels per locale
// ---------------------------------------------------------------------------
export const tagsI18n = pgTable(
  'tags_i18n',
  {
    tagId: uuid('tag_id').notNull(),
    locale: text('locale').notNull(),
    label: text('label').notNull(),
    source: text('source').notNull().default('human'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.tagId, t.locale] }),
  }),
);

export type TagI18n = typeof tagsI18n.$inferSelect;
export type NewTagI18n = typeof tagsI18n.$inferInsert;

// ---------------------------------------------------------------------------
// entity_tags — M:N entity ↔ tag (source of truth; triggers maintain tags_cache)
// ---------------------------------------------------------------------------
export const entityTags = pgTable(
  'entity_tags',
  {
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    tagId: uuid('tag_id').notNull(),
    addedBy: uuid('added_by').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.entityType, t.entityId, t.tagId] }),
    idxTag: index('entity_tags_tag_idx').on(t.tagId),
    idxEntity: index('entity_tags_entity_idx').on(t.entityType, t.entityId),
  }),
);

export type EntityTag = typeof entityTags.$inferSelect;
export type NewEntityTag = typeof entityTags.$inferInsert;

// ---------------------------------------------------------------------------
// entity_categories — M:N entity ↔ category (ADR 009 D1; sibling of entity_tags)
// "Additional cross-unit categories beyond primary" (content-traits §4).
// ---------------------------------------------------------------------------
export const entityCategories = pgTable(
  'entity_categories',
  {
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    categoryId: uuid('category_id').notNull(),
    addedBy: uuid('added_by').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.entityType, t.entityId, t.categoryId] }),
    idxCategory: index('entity_categories_category_idx').on(t.categoryId),
    idxEntity: index('entity_categories_entity_idx').on(t.entityType, t.entityId),
  }),
);

export type EntityCategory = typeof entityCategories.$inferSelect;
export type NewEntityCategory = typeof entityCategories.$inferInsert;

// ---------------------------------------------------------------------------
// categories — topic taxonomy nodes
// ---------------------------------------------------------------------------
export const categories = pgTable(
  'categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    parentId: uuid('parent_id'),
    label: text('label').notNull(),
    icon: text('icon'),
    sensitive: boolean('sensitive').notNull().default(false),
    displayOrder: integer('display_order').notNull().default(0),
    // P3.3 (ADR 009 D2): member-add provenance. source 'editorial' | 'member'.
    createdBy: uuid('created_by'),
    source: text('source').notNull().default('editorial'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxSlug: index('categories_slug_idx').on(t.slug),
    idxParent: index('categories_parent_idx').on(t.parentId),
  }),
);

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;

// ---------------------------------------------------------------------------
// categories_i18n — per-locale category labels
// ---------------------------------------------------------------------------
export const categoriesI18n = pgTable(
  'categories_i18n',
  {
    categoryId: uuid('category_id').notNull(),
    locale: text('locale').notNull(),
    label: text('label').notNull(),
    source: text('source').notNull().default('human'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.categoryId, t.locale] }),
  }),
);

export type CategoryI18n = typeof categoriesI18n.$inferSelect;
export type NewCategoryI18n = typeof categoriesI18n.$inferInsert;

// ---------------------------------------------------------------------------
// category_meta — sensitivity + notes (preserves v1 category_meta)
// ---------------------------------------------------------------------------
export const categoryMeta = pgTable('category_meta', {
  categoryId: uuid('category_id').primaryKey().notNull(),
  sensitive: boolean('sensitive').notNull().default(false),
  notes: text('notes'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type CategoryMeta = typeof categoryMeta.$inferSelect;
export type NewCategoryMeta = typeof categoryMeta.$inferInsert;
