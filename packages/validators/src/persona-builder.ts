import { z } from 'zod';
import { personaKey } from './profile';

// Full persona-aware save (used by the optional Roles card on the edit page).
export const saveProfileSchema = z
  .object({
    personas: z
      .array(personaKey)
      .min(1, 'Choose at least one role')
      .max(7, 'Choose up to seven roles'),
    defaultPersona: personaKey,
    bio: z.string().max(500).optional().nullable(),
    tagline: z.string().max(120).optional().nullable(),
    primaryLocalityId: z.string().uuid().optional().nullable(),
  })
  .refine((d) => d.personas.includes(d.defaultPersona), {
    message: 'Your primary role must be one of your selected roles',
    path: ['defaultPersona'],
  });

export type SaveProfileInput = z.infer<typeof saveProfileSchema>;

// Profile Builder v2 wizard save (ADR 008): bio + tagline + primaryLocalityId only.
// Personas are not touched by the 3-step wizard — they default silently to
// ['sevapremi'] / 'sevapremi' on first save if not previously set.
export const saveBuilderProfileSchema = z.object({
  bio: z.string().max(500).optional().nullable(),
  tagline: z.string().max(120).optional().nullable(),
  primaryLocalityId: z.string().uuid().optional().nullable(),
});

export type SaveBuilderProfileInput = z.infer<typeof saveBuilderProfileSchema>;
