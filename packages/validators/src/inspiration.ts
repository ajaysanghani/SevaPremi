import { z } from 'zod';
import { PROBLEM_CATEGORIES } from './post-enums';

export const SOURCE_PLATFORMS = [
  'youtube',
  'x',
  'news',
  'blog',
  'facebook',
  'instagram',
  'tiktok',
  'other',
] as const;

export type SourcePlatform = (typeof SOURCE_PLATFORMS)[number];

export const LOCALITY_TYPES = [
  'urban_ward',
  'rural_village',
  'panchayat',
  'taluka',
  'district',
  'city',
  'state',
  'national',
] as const;

export type ApplicableLocalityType = (typeof LOCALITY_TYPES)[number];

export const INSPIRATION_VERIFICATION_STATUSES = [
  'draft',
  'in_review',
  'verified',
  'rejected',
] as const;

export type InspirationVerificationStatus = (typeof INSPIRATION_VERIFICATION_STATUSES)[number];

// Returned from AI surface, shown to user for confirmation.
// Hard rule 3: AI never silently writes — this is extracted data only,
// not persisted until the user confirms and submits.
export const inspirationExtractResultSchema = z.object({
  source_platform: z.enum(SOURCE_PLATFORMS),
  source_creator_handle: z.string().max(200).nullable().optional(),
  source_language: z.string().max(20).nullable().optional(),
  source_thumbnail_url: z.string().url().nullable().optional(),
});

export type InspirationExtractResult = z.infer<typeof inspirationExtractResultSchema>;

// Full validated form submission
export const submitInspirationSchema = z.object({
  source_url: z.string().url('Please enter a valid URL'),
  source_platform: z.enum(SOURCE_PLATFORMS),
  title: z.string().min(5, 'Title must be at least 5 characters').max(300),
  commentary: z.string().min(20, 'Add at least 20 characters of commentary').max(2000),
  applicable_categories: z.array(z.enum(PROBLEM_CATEGORIES)).min(1, 'Select at least one category'),
  applicable_locality_types: z
    .array(z.enum(LOCALITY_TYPES))
    .min(1, 'Select at least one locality type'),
  source_lang: z.string().min(2).max(10).default('en'),
  // Confirmed from AI extract (user may edit)
  source_creator_handle: z.string().max(200).optional(),
  source_language: z.string().max(20).optional(),
  source_thumbnail_url: z.string().url().optional().or(z.literal('')),
});

export type SubmitInspiration = z.infer<typeof submitInspirationSchema>;
