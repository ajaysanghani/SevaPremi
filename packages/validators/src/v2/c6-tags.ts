/**
 * v2 Validators · Cluster 6 · Tags & categories
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const TagStatusEnum = z.enum(['suggested', 'approved', 'deprecated', 'replaced']);
export type TagStatus = z.infer<typeof TagStatusEnum>;

// entity_type for entity_tags is the wide canonical set
export const EntityTagEntityTypeEnum = z.enum([
  'content',
  'action_circle',
  'local_circle',
  'event',
  'stakeholder',
  'profile',
  'sevashop_listing',
  'swavikas_track',
  'swavikas_module',
  'yatra',
  'webinar',
  'kendra',
  'compass_corpus_item',
  'micro_grant',
]);
export type EntityTagEntityType = z.infer<typeof EntityTagEntityTypeEnum>;

const I18nSourceEnum = z.enum(['human', 'machine']);

// ---------------------------------------------------------------------------
// tags
// ---------------------------------------------------------------------------
export const TagInsertSchema = z.object({
  id: z.string().uuid().optional(),
  canonicalTag: z.string().min(1).max(100),
  aliases: z.array(z.string()).default([]),
  category: z.string().max(100).optional(),
  status: TagStatusEnum.default('suggested'),
  replacesWith: z.string().max(100).optional(),
  approvedBy: z.string().uuid().optional(),
  approvedAt: z.date().optional(),
});
export type TagInsert = z.infer<typeof TagInsertSchema>;

export const TagSelectSchema = TagInsertSchema.extend({
  id: z.string().uuid(),
  usageCount: z.number().int().min(0).default(0),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type TagSelect = z.infer<typeof TagSelectSchema>;

// ---------------------------------------------------------------------------
// tags_i18n
// ---------------------------------------------------------------------------
export const TagI18nInsertSchema = z.object({
  tagId: z.string().uuid(),
  locale: z.string().min(2).max(10),
  label: z.string().min(1).max(200),
  source: I18nSourceEnum.default('human'),
});
export type TagI18nInsert = z.infer<typeof TagI18nInsertSchema>;

export const TagI18nSelectSchema = TagI18nInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type TagI18nSelect = z.infer<typeof TagI18nSelectSchema>;

// ---------------------------------------------------------------------------
// entity_tags
// ---------------------------------------------------------------------------
export const EntityTagInsertSchema = z.object({
  entityType: EntityTagEntityTypeEnum,
  entityId: z.string().uuid(),
  tagId: z.string().uuid(),
  addedBy: z.string().uuid(),
});
export type EntityTagInsert = z.infer<typeof EntityTagInsertSchema>;

export const EntityTagSelectSchema = EntityTagInsertSchema.extend({
  createdAt: z.date(),
});
export type EntityTagSelect = z.infer<typeof EntityTagSelectSchema>;

// ---------------------------------------------------------------------------
// categories
// ---------------------------------------------------------------------------
export const CategoryInsertSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().min(1).max(100),
  parentId: z.string().uuid().optional(),
  label: z.string().min(1).max(200),
  icon: z.string().max(50).optional(),
  sensitive: z.boolean().default(false),
  displayOrder: z.number().int().min(0).default(0),
});
export type CategoryInsert = z.infer<typeof CategoryInsertSchema>;

export const CategorySelectSchema = CategoryInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type CategorySelect = z.infer<typeof CategorySelectSchema>;

// ---------------------------------------------------------------------------
// categories_i18n
// ---------------------------------------------------------------------------
export const CategoryI18nInsertSchema = z.object({
  categoryId: z.string().uuid(),
  locale: z.string().min(2).max(10),
  label: z.string().min(1).max(200),
  source: I18nSourceEnum.default('human'),
});
export type CategoryI18nInsert = z.infer<typeof CategoryI18nInsertSchema>;

export const CategoryI18nSelectSchema = CategoryI18nInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type CategoryI18nSelect = z.infer<typeof CategoryI18nSelectSchema>;

// ---------------------------------------------------------------------------
// category_meta
// ---------------------------------------------------------------------------
export const CategoryMetaInsertSchema = z.object({
  categoryId: z.string().uuid(),
  sensitive: z.boolean().default(false),
  notes: z.string().max(2000).optional(),
});
export type CategoryMetaInsert = z.infer<typeof CategoryMetaInsertSchema>;

export const CategoryMetaSelectSchema = CategoryMetaInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type CategoryMetaSelect = z.infer<typeof CategoryMetaSelectSchema>;
