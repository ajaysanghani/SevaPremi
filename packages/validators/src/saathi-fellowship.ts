import { z } from 'zod';

export const SAATHI_INTEREST_SOURCES = [
  'landing_page',
  'kendra_event',
  'referral',
  'other',
] as const;

export type SaathiInterestSource = (typeof SAATHI_INTEREST_SOURCES)[number];

const trueOnly = z.literal(true, {
  errorMap: () => ({ message: 'You must confirm this to apply.' }),
});

const optionalNonEmpty = (max: number) =>
  z
    .string()
    .max(max)
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined));

export const saathiInterestSignalSchema = z.object({
  name: z.string().min(1, 'Please enter your name.').max(120, 'Name is too long.'),
  phone: z
    .string()
    .min(6, 'Please enter a valid phone number.')
    .max(32, 'Phone number is too long.')
    .regex(/^[+0-9()\-\s]+$/, 'Phone number can only contain digits, +, -, spaces and brackets.'),
  email: z.string().email('Please enter a valid email.').max(254).optional().or(z.literal('')),
  localityText: z
    .string()
    .min(1, 'Please tell us where you would work.')
    .max(240, 'Location description is too long.'),
  age: z
    .number({ invalid_type_error: 'Age must be a number.' })
    .int('Age must be a whole number.')
    .min(16, 'You must be at least 16 to apply.')
    .max(100, 'Please enter a realistic age.')
    .optional(),
  languages: z.array(z.string().min(1).max(40)).max(10).default([]),
  whyText: optionalNonEmpty(500),
  pastCommunityWorkText: optionalNonEmpty(500),

  time3To6MonthsConfirmed: trueOnly,
  noPoliticalRoleConfirmed: trueOnly,
  charterReadConfirmed: trueOnly,

  source: z.enum(SAATHI_INTEREST_SOURCES).default('landing_page'),
  referrerUrl: z.string().url().max(2048).optional().or(z.literal('')),
  utmSource: z.string().max(120).optional().or(z.literal('')),
  utmCampaign: z.string().max(120).optional().or(z.literal('')),
});

export type SaathiInterestSignalInput = z.infer<typeof saathiInterestSignalSchema>;
