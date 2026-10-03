import { z } from 'zod';

/**
 * Smart Human — the "Kids Zero Mobile Phone" campaign landing
 * (`/kids-zero-mobile-phone`).
 *
 * The page stores nothing: the compose block validates locally and hands the
 * message to WhatsApp (or a mailto: fallback). There is no table, no server
 * action and no PII at rest — so this schema exists purely to keep the client
 * form honest and to keep the message builder's input shape typed.
 */

/** Who the visitor says they are. Drives CTA labels and the WhatsApp prefill. */
export const SMART_HUMAN_ROLES = [
  'parent',
  'teacher',
  'community_leader',
  'youth_mentor',
  'ngo',
] as const;

export type SmartHumanRole = (typeof SMART_HUMAN_ROLES)[number];

export const smartHumanRole = z.enum(SMART_HUMAN_ROLES);

/** Which compose block the message came from. */
export const SMART_HUMAN_INTENTS = ['workshop', 'suggestion'] as const;

export type SmartHumanIntent = (typeof SMART_HUMAN_INTENTS)[number];

export const smartHumanIntent = z.enum(SMART_HUMAN_INTENTS);

export const smartHumanComposeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Please add your name.')
    .max(80, 'Please keep your name under 80 characters.'),
  role: smartHumanRole,
  place: z
    .string()
    .trim()
    .min(1, 'Please add your village or city.')
    .max(80, 'Please keep this under 80 characters.'),
  /** Willing to run the programme where they live. */
  pilot: z.enum(['yes', 'no']),
  message: z.string().trim().max(400, 'Please keep this under 400 characters.').default(''),
});

export type SmartHumanComposeInput = z.infer<typeof smartHumanComposeSchema>;
