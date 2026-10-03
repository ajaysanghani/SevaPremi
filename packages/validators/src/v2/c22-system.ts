/**
 * v2 Validators · Cluster 22 · System configuration
 */
import { z } from 'zod';

export const UpsertSystemConfigSchema = z.object({
  key: z
    .string()
    .min(1)
    .max(256)
    .regex(/^[a-z0-9_.:-]+$/),
  value: z.string().min(1).max(8000),
  description: z.string().max(1000).optional(),
  updatedBy: z.string().uuid().optional(),
});

export type UpsertSystemConfig = z.infer<typeof UpsertSystemConfigSchema>;

export const UpsertSystemThresholdSchema = z.object({
  key: z
    .string()
    .min(1)
    .max(256)
    .regex(/^[a-z0-9_.:-]+$/),
  value: z.string().regex(/^-?\d+(\.\d+)?$/),
  unit: z.string().max(64).optional(),
  description: z.string().max(1000).optional(),
  updatedBy: z.string().uuid().optional(),
});

export type UpsertSystemThreshold = z.infer<typeof UpsertSystemThresholdSchema>;

export const InsertRateLimitPolicySchema = z.object({
  action: z.string().min(1).max(128),
  windowSeconds: z.number().int().min(1),
  maxRequests: z.number().int().min(1),
  burstMaxRequests: z.number().int().min(1).optional(),
  description: z.string().max(1000).optional(),
  isActive: z.boolean().default(true),
});

export type InsertRateLimitPolicy = z.infer<typeof InsertRateLimitPolicySchema>;

export const InsertStageSlaSchema = z.object({
  problemType: z.string().min(1).max(64),
  stage: z.string().min(1).max(64),
  warnAfterHours: z.number().int().min(1),
  escalateAfterHours: z.number().int().min(1),
  isActive: z.boolean().default(true),
});

export type InsertStageSla = z.infer<typeof InsertStageSlaSchema>;
