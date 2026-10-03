/**
 * v2 Validators · Cluster 3 · Location
 */
import { z } from 'zod';

import { locationType } from '../location-types';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
// Canonical source: ../location-types.ts (ADR 016, 23-value/4-class taxonomy).
export const LocalityLayerEnum = locationType;
export type LocalityLayer = z.infer<typeof LocalityLayerEnum>;

export const DisambiguationResolutionEnum = z.enum(['redirect', 'disambiguate']);
export type DisambiguationResolution = z.infer<typeof DisambiguationResolutionEnum>;

export const LocalityRelationKindEnum = z.enum(['also_in', 'services', 'informally_part_of']);
export type LocalityRelationKind = z.infer<typeof LocalityRelationKindEnum>;

export const PlanningRegionInclusionEnum = z.enum(['full', 'partial']);
export type PlanningRegionInclusion = z.infer<typeof PlanningRegionInclusionEnum>;

const I18nSourceEnum = z.enum(['human', 'machine']);

// ---------------------------------------------------------------------------
// localities
// ---------------------------------------------------------------------------
export const LocalityInsertSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().min(1).max(200),
  layer: LocalityLayerEnum,
  parentId: z.string().uuid().optional(),
  path: z.array(z.string()).default([]),
  canonicalUrlPath: z.string().max(500).optional(),
  lgdCode: z.string().max(20).optional(),
  aliases: z.array(z.string()).default([]),
  pincodes: z.array(z.string()).default([]),
  name: z.string().min(1).max(300),
  nameLocal: z.string().max(300).optional(),
  osmAdminLevel: z.number().int().min(1).max(12).optional(),
  archetype: z.string().max(100).optional(),
  isEmergentSite: z.boolean().default(false),
  metadata: z.record(z.unknown()).default({}),
});
export type LocalityInsert = z.infer<typeof LocalityInsertSchema>;

export const LocalitySelectSchema = LocalityInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type LocalitySelect = z.infer<typeof LocalitySelectSchema>;

// ---------------------------------------------------------------------------
// localities_i18n
// ---------------------------------------------------------------------------
export const LocalityI18nInsertSchema = z.object({
  localityId: z.string().uuid(),
  locale: z.string().min(2).max(10),
  name: z.string().min(1).max(300),
  source: I18nSourceEnum.default('human'),
});
export type LocalityI18nInsert = z.infer<typeof LocalityI18nInsertSchema>;

export const LocalityI18nSelectSchema = LocalityI18nInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type LocalityI18nSelect = z.infer<typeof LocalityI18nSelectSchema>;

// ---------------------------------------------------------------------------
// locality_disambiguations
// ---------------------------------------------------------------------------
export const LocalityDisambiguationInsertSchema = z.object({
  shortSlug: z.string().min(1).max(200),
  resolution: DisambiguationResolutionEnum,
  canonicalPath: z.string().max(500).optional(),
  candidatesJsonb: z.array(z.unknown()).default([]),
});
export type LocalityDisambiguationInsert = z.infer<typeof LocalityDisambiguationInsertSchema>;

export const LocalityDisambiguationSelectSchema = LocalityDisambiguationInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type LocalityDisambiguationSelect = z.infer<typeof LocalityDisambiguationSelectSchema>;

// ---------------------------------------------------------------------------
// planning_regions
// ---------------------------------------------------------------------------
export const PlanningRegionInsertSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().min(1).max(200),
  name: z.string().min(1).max(300),
  authority: z.string().max(300).optional(),
  establishedAt: z.string().optional(),
  primaryStateId: z.string().uuid().optional(),
  crossBorder: z.boolean().default(false),
  metadata: z.record(z.unknown()).default({}),
});
export type PlanningRegionInsert = z.infer<typeof PlanningRegionInsertSchema>;

export const PlanningRegionSelectSchema = PlanningRegionInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type PlanningRegionSelect = z.infer<typeof PlanningRegionSelectSchema>;

// ---------------------------------------------------------------------------
// locality_planning_regions
// ---------------------------------------------------------------------------
export const LocalityPlanningRegionInsertSchema = z.object({
  localityId: z.string().uuid(),
  planningRegionId: z.string().uuid(),
  inclusion: PlanningRegionInclusionEnum.default('full'),
});
export type LocalityPlanningRegionInsert = z.infer<typeof LocalityPlanningRegionInsertSchema>;

export const LocalityPlanningRegionSelectSchema = LocalityPlanningRegionInsertSchema.extend({
  createdAt: z.date(),
});
export type LocalityPlanningRegionSelect = z.infer<typeof LocalityPlanningRegionSelectSchema>;
