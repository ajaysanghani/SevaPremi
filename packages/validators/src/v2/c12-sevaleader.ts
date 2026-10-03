/**
 * v2 Validators · Cluster 12 · SevaLeaders
 */
import { z } from 'zod';

export const SevaleaderKindEnum = z.enum(['community', 'domain', 'local', 'regional', 'national']);

export const UpsertSevaleaderProfileSchema = z.object({
  profileId: z.string().uuid(),
  sevaleaderKinds: z.array(SevaleaderKindEnum).default([]),
  solutionsAuthored: z.number().int().min(0).default(0),
  circlesLed: z.number().int().min(0).default(0),
  domains: z.array(z.string().min(1).max(64)).default([]),
  score: z
    .string()
    .regex(/^\d+(\.\d+)?$/)
    .default('0'),
  formulaVersion: z.number().int().min(1).default(1),
  lastComputedAt: z.string().datetime().optional(),
});

export type UpsertSevaleaderProfile = z.infer<typeof UpsertSevaleaderProfileSchema>;
