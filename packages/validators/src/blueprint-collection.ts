import { z } from 'zod';

// P3.13 Slice 9 — editorial-curated marketplace collections. DB RLS gates writes
// to can_moderate(); these schemas validate shape for the admin curation UI.

export const COLLECTION_STATUSES = ['draft', 'active', 'archived'] as const;
export type CollectionStatus = (typeof COLLECTION_STATUSES)[number];

const slug = z
  .string()
  .trim()
  .min(2, 'Slug too short')
  .max(80, 'Slug too long')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Lowercase letters, numbers and single hyphens only');

export const blueprintCollectionUpsertInput = z.object({
  slug,
  title: z.string().trim().min(2, 'Title too short').max(160, 'Title too long'),
  description_md: z.string().trim().max(5000).optional().nullable(),
  status: z.enum(COLLECTION_STATUSES).default('draft'),
  position: z.number().int().min(0).max(10000).default(0),
});

export type BlueprintCollectionUpsertInput = z.infer<typeof blueprintCollectionUpsertInput>;

export const blueprintCollectionItemInput = z.object({
  blueprint_content_id: z.string().uuid('Must be a valid blueprint UUID'),
  position: z.number().int().min(0).max(10000).default(0),
});

export type BlueprintCollectionItemInput = z.infer<typeof blueprintCollectionItemInput>;

// Public shape rendered on /solution-marketplace/collections.
export type BlueprintCollectionPublic = {
  slug: string;
  title: string;
  description_md: string | null;
  cover_bucket: string | null;
  cover_key: string | null;
  item_count: number;
};
