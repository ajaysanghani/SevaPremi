import { z } from 'zod';

// Kept in lockstep with the profile_places_kind_check CHECK (ADR 017).
export const placeKind = z.enum([
  'home',
  'work',
  'native',
  'vacation',
  'other',
  'want_to_transform',
  'aspire_to_visit',
  'volunteer_target',
]);
export type PlaceKind = z.infer<typeof placeKind>;

export const addProfilePlaceSchema = z.object({
  kind: placeKind,
  title: z.string().min(1, 'Add a label').max(100),
  lat: z.number().min(-90).max(90).optional().nullable(),
  lng: z.number().min(-180).max(180).optional().nullable(),
  localityId: z.string().uuid().optional().nullable(),
  isPrimary: z.boolean().default(false),
  isPublic: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
});

export const updateProfilePlaceSchema = addProfilePlaceSchema.extend({
  id: z.string().uuid(),
});

export type AddProfilePlaceInput = z.infer<typeof addProfilePlaceSchema>;
export type UpdateProfilePlaceInput = z.infer<typeof updateProfilePlaceSchema>;
