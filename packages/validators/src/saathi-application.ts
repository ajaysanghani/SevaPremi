import { z } from 'zod';

// =============================================================================
// Saathi Application — full Fellowship application schemas (P2.7.2 PR 1).
//
// This schema is shared between client and server (CLAUDE.md hard rule 2).
// File uploads are validated separately in the Server Action; see
// saathiApplicationFileLimits below.
// =============================================================================

export const SAATHI_APPLICATION_STATUSES = [
  'submitted',
  'under_review',
  'approved',
  'rejected',
  'withdrawn',
  'completion_requested',
  'completed',
  'expired',
] as const;
export type SaathiApplicationStatus = (typeof SAATHI_APPLICATION_STATUSES)[number];

export const SAATHI_VIDEO_HOST_PATTERN =
  /^https:\/\/(drive\.google\.com|docs\.google\.com|www\.youtube\.com|youtu\.be|vimeo\.com|loom\.com)\/.+/i;

const trueOnly = z.literal(true, {
  errorMap: () => ({ message: 'You must confirm this to apply.' }),
});

const trimmedOptional = (max: number) =>
  z
    .string()
    .max(max)
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined));

// -----------------------------------------------------------------------------
// Form-level schema (text fields only — files are FormData and validated in
// the Server Action against `saathiApplicationFileLimits`).
// -----------------------------------------------------------------------------
export const saathiApplicationFormSchema = z.object({
  legalFullName: z
    .string()
    .min(2, 'Please enter your full legal name as it appears on Aadhaar.')
    .max(120, 'Name is too long.'),
  phone: z
    .string()
    .min(6, 'Please enter a valid phone number.')
    .max(32, 'Phone number is too long.')
    .regex(/^[+0-9()\-\s]+$/, 'Phone number can only contain digits, +, -, spaces and brackets.'),
  email: z.string().email('Please enter a valid email.').max(254),
  dateOfBirth: z.string().date().optional().or(z.literal('')),

  aadhaarLast4: z.string().regex(/^[0-9]{4}$/, 'Please enter the last 4 digits of your Aadhaar.'),

  videoIntroUrl: z
    .string()
    .url('Please paste a valid URL.')
    .regex(
      SAATHI_VIDEO_HOST_PATTERN,
      'Video must be hosted on Google Drive, YouTube, Vimeo, or Loom.',
    ),

  proposedDurationMonths: z
    .number({ invalid_type_error: 'Pick a duration.' })
    .int('Months must be a whole number.')
    .min(1, 'Minimum 1 month.')
    .max(6, 'Maximum 6 months.'),
  proposedHoursPerWeek: z
    .number({ invalid_type_error: 'Pick hours per week.' })
    .int('Hours must be a whole number.')
    .min(5, 'Minimum 5 hours/week.')
    .max(50, 'Maximum 50 hours/week.'),

  keySkills: z
    .array(z.string().min(2, 'Skill is too short.').max(60, 'Skill is too long.'))
    .min(1, 'Please list at least one skill.')
    .max(10, 'Up to 10 skills.'),

  localityText: z
    .string()
    .min(2, 'Please tell us where you would work.')
    .max(240, 'Location description is too long.'),

  whyText: z
    .string()
    .min(50, 'Please write at least a couple of sentences (50 characters min).')
    .max(1000, 'Please keep this under 1000 characters.'),
  pastCommunityWorkText: trimmedOptional(1000),

  charterReadConfirmed: trueOnly,
  noPoliticalRoleConfirmed: trueOnly,
  age18PlusConfirmed: trueOnly,

  sourceSignalId: z.string().uuid().optional(),
});

export type SaathiApplicationFormInput = z.infer<typeof saathiApplicationFormSchema>;

// -----------------------------------------------------------------------------
// File limits — enforced both client-side (input accept + size guard) and
// server-side (Server Action). Storage bucket policies enforce mime + size
// at the data layer as a final defence.
// -----------------------------------------------------------------------------
export const saathiApplicationFileLimits = {
  aadhaar: {
    maxBytes: 5 * 1024 * 1024,
    accept: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const,
    acceptAttr: 'image/jpeg,image/png,image/webp,application/pdf',
  },
  photo: {
    maxBytes: 2 * 1024 * 1024,
    accept: ['image/jpeg', 'image/png', 'image/webp'] as const,
    acceptAttr: 'image/jpeg,image/png,image/webp',
  },
} as const;

// -----------------------------------------------------------------------------
// Helpers used by the Server Action.
// -----------------------------------------------------------------------------
export function isAcceptedAadhaarMime(mime: string): boolean {
  return (saathiApplicationFileLimits.aadhaar.accept as readonly string[]).includes(mime);
}

export function isAcceptedPhotoMime(mime: string): boolean {
  return (saathiApplicationFileLimits.photo.accept as readonly string[]).includes(mime);
}
