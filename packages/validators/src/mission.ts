import { z } from 'zod';

/** Mission to Movement form: option lists, limits and the submission schema. */

export const MISSION_CATEGORIES = [
  'Social Change',
  'Community Development',
  'Business / Startup',
  'Education / Learning',
  'Environment / Nature',
  'Health and Well-being',
  'Youth Development',
  'Non-Profit / NGO',
  'Technology / Innovation',
  'Other',
] as const;

export const MISSION_STAGES = [
  'Just an idea',
  'Exploring and researching',
  'Developing a concept',
  'Already started working',
  'Have an existing team',
  'Have an established organisation',
] as const;

export const MISSION_SUPPORT = [
  'Co-founder',
  'Volunteers',
  'Subject Matter Experts',
  'Mentors',
  'Technology',
  'Marketing',
  'Business Development',
  'Funding',
  'Research',
  'Community Engagement',
  'Other',
] as const;

export const MISSION_AGE_GROUPS = ['18-24', '25-34', '35-44', '45-59', '60 and above'] as const;

export const MISSION_WORKING = ['Alone', 'With a team'] as const;

const line = (max = 120) =>
  z.string().trim().max(max, `Keep this under ${max} characters`).default('');
const paragraph = () => line(1500);
// An untouched radio group reports null, which means the same as no answer.
const choice = <T extends readonly [string, ...string[]]>(options: T) =>
  z
    .union([z.enum(options), z.literal('')])
    .nullish()
    .transform((v) => v ?? '');

/** Only name, email, mobile and the privacy consent are required. */
export const missionSubmissionSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name').max(100, 'Keep this under 100 characters'),
  email: z.string().trim().email('Enter an email address like name@example.com').max(200),
  mobile: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s()-]/g, ''))
    .pipe(z.string().regex(/^\+?\d{10,15}$/, 'Enter a mobile number with at least 10 digits')),
  city: line(),
  state: line(),
  ageGroup: choice(MISSION_AGE_GROUPS),
  role: line(),

  initiativeName: line(),
  category: choice(MISSION_CATEGORIES),
  missionSentence: line(400),
  problem: paragraph(),
  beneficiaries: paragraph(),
  importance: paragraph(),
  threeYearChange: paragraph(),

  stage: choice(MISSION_STAGES),
  working: choice(MISSION_WORKING),
  capabilities: paragraph(),
  support: z.array(z.enum(MISSION_SUPPORT)).max(MISSION_SUPPORT.length).default([]),

  ninetyDayGoal: paragraph(),
  challenge: paragraph(),
  wantsToConnect: z.boolean().default(false),

  agreeUpdates: z.boolean().default(false),
  agreePrivacy: z.boolean().refine((v) => v, 'Tick this box so we can save your mission'),
});

export type MissionSubmission = z.output<typeof missionSubmissionSchema>;
export type MissionFormValues = z.input<typeof missionSubmissionSchema>;
