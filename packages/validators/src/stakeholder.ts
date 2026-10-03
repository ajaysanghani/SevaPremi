import { z } from 'zod';

export const STAKEHOLDER_ROLES = [
  'govt_body',
  'ngo',
  'rwa',
  'individual',
  'media',
  'corporate',
  'family',
  'school',
  'other',
] as const;

export const stakeholderRole = z.enum(STAKEHOLDER_ROLES);
export type StakeholderRole = z.infer<typeof stakeholderRole>;

export const JURISDICTION_SCOPES = [
  'household',
  'street',
  'locality',
  'ward_or_panchayat',
  'block',
  'city',
  'district',
  'state',
  'national',
  'multi_state',
  'international',
] as const;

export const jurisdictionScope = z.enum(JURISDICTION_SCOPES);
export type JurisdictionScope = z.infer<typeof jurisdictionScope>;

export const STAKEHOLDER_CATEGORIES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const;
export const stakeholderCategory = z.enum(STAKEHOLDER_CATEGORIES);
export type StakeholderCategory = z.infer<typeof stakeholderCategory>;

export const PRIMARY_LEVERS = [
  'regulate',
  'fund',
  'implement',
  'advocate',
  'monitor',
  'service_delivery',
] as const;
export const primaryLever = z.enum(PRIMARY_LEVERS);
export type PrimaryLever = z.infer<typeof primaryLever>;

export const RELEVANCE_KINDS = ['owner', 'notified', 'follower'] as const;
export const relevanceKind = z.enum(RELEVANCE_KINDS);
export type RelevanceKind = z.infer<typeof relevanceKind>;

const trimmed = (min: number, max: number) => z.string().trim().min(min).max(max);

export const createStakeholderSchema = z
  .object({
    slug: z
      .string()
      .min(3)
      .max(80)
      .regex(/^[a-z0-9-]+$/)
      .optional(), // server-generated from name if omitted
    name: trimmed(2, 200),
    role: stakeholderRole,
    jurisdiction_scope: jurisdictionScope.default('locality'),
    locality_id: z.string().uuid().optional(),
    pincode: z
      .string()
      .regex(/^\d{6}$/)
      .optional(),
    district: trimmed(2, 120).optional(),
    state: trimmed(2, 120).optional(),
    contact_email: z.string().email().max(200).optional(),
    contact_phone: z
      .string()
      .regex(/^\+?[0-9\s-]{7,20}$/)
      .optional(),
    website: z.string().url().max(500).optional(),
    description: z.string().max(2000).optional(),
  })
  .strict(); // reject unknown keys — notably `verified`, `verified_by`, `verified_at`

export type CreateStakeholder = z.infer<typeof createStakeholderSchema>;

export const updateStakeholderSchema = createStakeholderSchema
  .partial()
  .extend({ id: z.string().uuid() })
  .strict();

export type UpdateStakeholder = z.infer<typeof updateStakeholderSchema>;

export const linkStakeholderSchema = z
  .object({
    post_id: z.string().uuid(),
    stakeholder_id: z.string().uuid(),
    relevance: relevanceKind,
  })
  .strict();

export type LinkStakeholder = z.infer<typeof linkStakeholderSchema>;

export const unlinkStakeholderSchema = linkStakeholderSchema;
export type UnlinkStakeholder = z.infer<typeof unlinkStakeholderSchema>;

export const notifyStakeholderSchema = z
  .object({
    post_id: z.string().uuid(),
    stakeholder_id: z.string().uuid(),
  })
  .strict();

export type NotifyStakeholder = z.infer<typeof notifyStakeholderSchema>;

export const verifyStakeholderSchema = z.object({ id: z.string().uuid() }).strict();

export type VerifyStakeholder = z.infer<typeof verifyStakeholderSchema>;

// ---------------------------------------------------------------------------
// CSV row shape — used by packages/db/src/seed/stakeholders-cleanliness.ts
// ---------------------------------------------------------------------------
// Mirrors the 13-column ecosystem CSV at
// packages/db/src/seed/raw/stakeholders-cleanliness.csv.
// All fields except `name`, `category`, `jurisdiction_scope`, and
// `jurisdiction_value` are nullable in source — empty CSV cells parse to
// empty strings, which the loader normalises to undefined before passing here.
export const stakeholderRowSchema = z
  .object({
    layer_no: z.coerce.number().int().min(1).max(11),
    layer_name: z.string().min(1).max(120),
    category: stakeholderCategory,
    name: z.string().trim().min(1).max(300),
    jurisdiction_scope: jurisdictionScope,
    jurisdiction_value: z.string().trim().min(1).max(120),
    mandate_summary: z.string().trim().max(2000).optional(),
    primary_lever: primaryLever.optional(),
    citizen_grievance_channel: z.string().trim().max(500).optional(),
    key_programs: z.string().trim().max(2000).optional(),
    url: z.string().url().max(500).optional(),
    last_active_year: z.coerce.number().int().min(2000).max(2100).optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .strict();

export type StakeholderRow = z.infer<typeof stakeholderRowSchema>;
