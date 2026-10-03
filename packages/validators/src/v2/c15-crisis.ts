/**
 * v2 Validators · Cluster 15 · Crisis events
 *
 * crisis_affected_localities and crisis_updates are [on-ship] per
 * migration-map Part 3b — validators added with those feature PRs.
 */
import { z } from 'zod';

export const CrisisKindEnum = z.enum([
  'flood',
  'drought',
  'earthquake',
  'cyclone',
  'fire',
  'epidemic',
  'industrial_accident',
  'conflict',
  'other',
]);

export const CrisisSeverityEnum = z.enum(['minor', 'moderate', 'severe', 'catastrophic']);

export const CrisisStatusEnum = z.enum(['active', 'monitoring', 'contained', 'closed']);

export const InsertCrisisEventSchema = z.object({
  slug: z
    .string()
    .min(3)
    .max(128)
    .regex(/^[a-z0-9-]+$/),
  kind: CrisisKindEnum,
  severity: CrisisSeverityEnum.default('moderate'),
  title: z.string().min(5).max(256),
  summary: z.string().min(10).max(4000),
  status: CrisisStatusEnum.default('active'),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().optional(),
  affectedCount: z.number().int().min(0).optional(),
  reportedBy: z.string().uuid().optional(),
});

export type InsertCrisisEvent = z.infer<typeof InsertCrisisEventSchema>;
