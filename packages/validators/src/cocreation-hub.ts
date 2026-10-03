import { z } from 'zod';

// CHECK-set parity with supabase/migrations/20260712000010_hub_interest_signals.sql
// is pinned by packages/db/src/__tests__/validator-hub-interest-parity.test.ts —
// change both in the same PR (and per ADR 021, a widen needs its own mini-ADR).

export const HUB_ORG_TYPES = [
  'academic',
  'corporate',
  'ngo',
  'community',
  'government',
  'startup',
  'incubator_coworking',
  'professional_association',
  'rwa',
  'village_panchayat',
  'shg',
  'religious_spiritual',
  'youth',
] as const;

export type HubOrgType = (typeof HUB_ORG_TYPES)[number];

export const HUB_EXPECTED_MEMBERS = ['under_10', '10_15', '15_30', '30_plus'] as const;

export type HubExpectedMembers = (typeof HUB_EXPECTED_MEMBERS)[number];

export const HUB_INTEREST_SOURCES = [
  'landing_page',
  'stakeholder_page',
  'referral',
  'other',
] as const;

export type HubInterestSource = (typeof HUB_INTEREST_SOURCES)[number];

const consentRequired = z.literal(true, {
  errorMap: () => ({ message: 'Please confirm we may contact you about your Hub.' }),
});

const optionalNonEmpty = (max: number) =>
  z
    .string()
    .max(max)
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined));

export const hubInterestSignalSchema = z.object({
  orgType: z.enum(HUB_ORG_TYPES, {
    errorMap: () => ({ message: 'Please choose your organization type.' }),
  }),
  orgName: z
    .string()
    .min(1, 'Please enter your organization name.')
    .max(160, 'Organization name is too long.'),

  contactName: z.string().min(1, 'Please enter your name.').max(120, 'Name is too long.'),
  roleInOrg: optionalNonEmpty(120),
  phone: z
    .string()
    .min(6, 'Please enter a valid phone number.')
    .max(32, 'Phone number is too long.')
    .regex(/^[+0-9()\-\s]+$/, 'Phone number can only contain digits, +, -, spaces and brackets.'),
  email: z.string().email('Please enter a valid email.').max(254).optional().or(z.literal('')),

  localityText: z
    .string()
    .min(1, 'Please tell us your city or locality.')
    .max(240, 'Location description is too long.'),
  expectedMembers: z.enum(HUB_EXPECTED_MEMBERS).optional(),
  circlesInterested: z.array(z.string().min(1).max(60)).max(10).default([]),

  whyText: optionalNonEmpty(500),

  contactConsentConfirmed: consentRequired,

  source: z.enum(HUB_INTEREST_SOURCES).default('landing_page'),
  referrerUrl: z.string().url().max(2048).optional().or(z.literal('')),
  utmSource: z.string().max(120).optional().or(z.literal('')),
  utmCampaign: z.string().max(120).optional().or(z.literal('')),
});

export type HubInterestSignalInput = z.infer<typeof hubInterestSignalSchema>;
