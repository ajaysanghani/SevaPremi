/**
 * v2 Validators · Member-add taxonomy forms (Phase 5)
 *
 * These schemas are the form layer, not the full DB insert schemas.
 * The server actions normalize slugs and add created_by / source before insert.
 */
import { z } from 'zod';
import { LOCATION_TYPE_VALUES, MEMBER_INSERTABLE_LOCATION_TYPES } from '../location-types';

// ---------------------------------------------------------------------------
// Member add forms
// ---------------------------------------------------------------------------

export const AddTagFormSchema = z.object({
  label: z
    .string()
    .min(2, 'Tag must be at least 2 characters')
    .max(80, 'Tag must be 80 characters or less')
    .trim(),
});
export type AddTagForm = z.infer<typeof AddTagFormSchema>;

export const AddCategoryFormSchema = z.object({
  label: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(200, 'Name must be 200 characters or less')
    .trim(),
  parentId: z.string().uuid('Please choose a parent category'),
});
export type AddCategoryForm = z.infer<typeof AddCategoryFormSchema>;

export const AddLocalityFormSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(300, 'Name must be 300 characters or less')
    .trim(),
  parentId: z.string().uuid('Please choose a parent (city, district, or state)'),
  // Member self-serve stays scoped to settlement + subdivision (see
  // MEMBER_INSERTABLE_LOCATION_TYPES) — official administrative/local-body
  // units are editorial/LGD-import-only, matching localities_insert_member.
  layer: z.enum(MEMBER_INSERTABLE_LOCATION_TYPES, {
    errorMap: () => ({ message: 'Please choose a locality type' }),
  }),
});
export type AddLocalityForm = z.infer<typeof AddLocalityFormSchema>;

// ---------------------------------------------------------------------------
// Admin actions
// ---------------------------------------------------------------------------

export const AdminEditTagSchema = z.object({
  id: z.string().uuid(),
  canonicalTag: z.string().min(1).max(100).optional(),
  category: z.string().max(100).optional(),
  status: z.enum(['approved', 'deprecated', 'replaced']).optional(),
});
export type AdminEditTag = z.infer<typeof AdminEditTagSchema>;

export const AdminMergeTagSchema = z.object({
  id: z.string().uuid(),
  replacesWith: z.string().min(1).max(100),
});
export type AdminMergeTag = z.infer<typeof AdminMergeTagSchema>;

export const AdminEditCategorySchema = z.object({
  id: z.string().uuid(),
  label: z.string().min(1).max(200).optional(),
  slug: z.string().min(1).max(100).optional(),
  parentId: z.string().uuid().nullable().optional(),
});
export type AdminEditCategory = z.infer<typeof AdminEditCategorySchema>;

export const AdminEditLocalitySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(300).optional(),
  slug: z.string().min(1).max(200).optional(),
  parentId: z.string().uuid().nullable().optional(),
  layer: z.enum(LOCATION_TYPE_VALUES).optional(),
});
export type AdminEditLocality = z.infer<typeof AdminEditLocalitySchema>;

export const AdminDeleteTaxonomySchema = z.object({
  kind: z.enum(['tag', 'category', 'locality']),
  id: z.string().uuid(),
});
export type AdminDeleteTaxonomy = z.infer<typeof AdminDeleteTaxonomySchema>;
