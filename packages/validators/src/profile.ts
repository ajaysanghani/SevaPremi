import { z } from 'zod';

export const RESERVED_USERNAMES = new Set([
  'admin',
  'api',
  'u',
  'join',
  'login',
  'sign-in',
  'sign-up',
  'signup',
  'signin',
  'dashboard',
  'problems',
  'solutions',
  'inspiration',
  'stories',
  'action-circles',
  'circles',
  'local-circles',
  'tags',
  'people',
  'localities',
  'missions',
  'providers',
  'media',
  'experts',
  'funding',
  'trending',
  'about',
  'auth',
  'be-a-sevapremi',
  'be-a-sevapremi-saathi',
  'help',
  'support',
  'coming-soon',
  'sneh-milan',
  'samaj-vikas',
  'sahayog-bazaar',
  'new',
  'edit',
  'create',
  'delete',
  'update',
  'settings',
  'me',
  'sevapremi',
  'sevasaathi',
  'sevaleader',
  'sevaexpert',
  'sevamentor',
]);

export const username = z
  .string()
  .min(3)
  .max(20)
  .regex(/^[A-Za-z0-9_-]+$/, 'Letters, numbers, _ and - only');

// Usernames are canonically lowercase: the transform normalises any casing the
// client sends so lookups and the unique check never depend on case.
export const usernameChangeSchema = z.object({
  username: z
    .string()
    .min(3, 'At least 3 characters')
    .max(20, 'At most 20 characters')
    .regex(/^[A-Za-z0-9_-]+$/, 'Letters, numbers, _ and - only')
    .transform((v) => v.toLowerCase())
    .refine((v) => !RESERVED_USERNAMES.has(v), 'That username is reserved'),
});

export type UsernameChangeInput = z.infer<typeof usernameChangeSchema>;

export const displayNameSchema = z.object({
  displayName: z.string().min(1, 'At least 1 character').max(80, 'At most 80 characters'),
});

// Inline "intro" edit (tagline + bio) from the profile page. Lengths mirror
// saveProfileSchema so the two editors agree.
export const updateIntroSchema = z.object({
  tagline: z.string().max(120, 'At most 120 characters').optional().nullable(),
  bio: z.string().max(500, 'At most 500 characters').optional().nullable(),
});

export type UpdateIntroInput = z.infer<typeof updateIntroSchema>;

// Member interests — follow/unfollow a locality, problem category, Samaj Vikas
// track, or tag from the profile. Maps to user_follows(entity_type, entity_id).
// 'tag' added in ADR 008 (personalization-signals, Phase 3).
export const interestSchema = z.object({
  entityType: z.enum(['locality', 'category', 'swavikas_track', 'tag']),
  entityId: z.string().uuid('Invalid id'),
});

export type InterestInput = z.infer<typeof interestSchema>;

// Visitor comment on a member profile.
export const commentSchema = z.object({
  body: z.string().trim().min(1, 'Write something first').max(2000, 'At most 2000 characters'),
});

export type CommentInput = z.infer<typeof commentSchema>;

export const profileInput = z.object({
  username,
  displayName: z.string().min(1).max(80).optional(),
});

export type ProfileInput = z.infer<typeof profileInput>;

// Canonical individual (SevaSaathi) persona keys. Must stay in sync with the
// seeded `persona_definitions` rows (applies_to='individual') — the DB
// validate_profile_personas() trigger enforces membership against that table.
// `sevapremi` is the default every member starts with. See docs/system-config.md.
export const PERSONA_KEYS = [
  'sevapremi',
  'leader',
  'expert',
  'influencer',
  'innovator',
  'donor',
  'connector',
] as const;

export type PersonaKey = (typeof PERSONA_KEYS)[number];

export const personaKey = z.enum(PERSONA_KEYS);

export const welcomeProfileInput = z
  .object({
    primaryLocalityId: z.string().uuid().nullable().optional(),
    categoryIds: z.array(z.string().uuid()).optional(),
    tagIds: z.array(z.string().uuid()).optional(),
    tourCompletedAt: z.string().datetime().nullable().optional(),
    // Intent picker (onboarding). Optional so an early/empty save still
    // validates; when present, defaultPersona must be one of personas.
    personas: z.array(personaKey).min(1).max(7).optional(),
    defaultPersona: personaKey.optional(),
  })
  .refine((d) => !d.personas || !d.defaultPersona || d.personas.includes(d.defaultPersona), {
    message: 'Your primary role must be one of your selected roles',
    path: ['defaultPersona'],
  });

export type WelcomeProfileInput = z.infer<typeof welcomeProfileInput>;
