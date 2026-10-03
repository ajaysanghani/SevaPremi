import { z } from 'zod';
import {
  PROBLEM_CATEGORIES,
  TAG_VOCABULARY,
  PROBLEM_STATUSES,
  FLAG_REASONS,
  REACTION_KINDS,
} from './post-enums';

export const createPostSchema = z.object({
  type: z.enum(['problem', 'idea', 'story']),
  slug: z
    .string()
    .min(3)
    .max(100)
    .regex(/^[a-z0-9-]+$/)
    .optional(), // server-generated
  locality_id: z.string().uuid().optional(),
  source_lang: z.string().min(2).max(10),
  source_modality: z.enum(['text', 'voice', 'image_ocr']).default('text'),
  visibility: z.enum(['public', 'unlisted', 'private']).default('public'),
  tags: z.array(z.string().min(1).max(50)).max(20).default([]),
  // i18n content (at least one locale required)
  title: z.string().min(5).max(300),
  // Body is optional — photo can carry the evidence. Cross-field rule on
  // createProblemSchema below enforces that body or media is present.
  body: z.string().max(50000).optional(),
});

// Lightweight media descriptor — storage already uploaded by client before submit
const submittedMediaSchema = z.object({
  kind: z.enum(['image', 'video', 'audio']),
  storage_path: z.string().min(1),
  public_url: z.string().optional(),
  alt_text: z.string().min(1).max(500).optional(),
});

export const createProblemSchema = createPostSchema
  .extend({
    type: z.literal('problem'),
    category: z.enum(PROBLEM_CATEGORIES),
    severity: z.number().int().min(1).max(5),
    pincode: z
      .string()
      .regex(/^\d{6}$/)
      .optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    media: z.array(submittedMediaSchema).max(10).optional(),
    links: z.array(z.string().url()).max(5).optional(),
  })
  .refine((v) => (v.body && v.body.trim().length > 0) || (v.media && v.media.length > 0), {
    message: 'problem.bodyOrPhotoRequired',
    path: ['body'],
  });

export const updateProblemStatusSchema = z.object({
  status: z.enum(PROBLEM_STATUSES),
  reason: z.string().max(500).optional(),
});

export const createFlagSchema = z.object({
  post_id: z.string().uuid(),
  reason: z.enum(FLAG_REASONS),
  note: z.string().max(1000).optional(),
});

export const createReactionSchema = z.object({
  post_id: z.string().uuid(),
  kind: z.enum(REACTION_KINDS),
});

// z.discriminatedUnion cannot contain .refine() members (Zod v3 limitation).
// Use z.union so the video branch can enforce captions/transcript requirement.
export const postMediaSchema = z.union([
  z.object({
    kind: z.literal('image'),
    storage_path: z.string().min(1),
    alt_text: z.string().min(3).max(500),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
  }),
  z
    .object({
      kind: z.literal('video'),
      storage_path: z.string().min(1),
      captions_path: z.string().optional(),
      transcript: z.string().optional(),
      duration_s: z.number().int().positive().optional(),
    })
    .refine((d) => d.captions_path || d.transcript, {
      message: 'Video requires captions_path or transcript',
    }),
  z.object({
    kind: z.literal('audio'),
    storage_path: z.string().min(1),
    transcript: z.string().min(1),
    duration_s: z.number().int().positive().optional(),
  }),
]);

export type CreatePost = z.infer<typeof createPostSchema>;
export type CreateProblem = z.infer<typeof createProblemSchema>;
export type UpdateProblemStatus = z.infer<typeof updateProblemStatusSchema>;
export type CreateFlag = z.infer<typeof createFlagSchema>;
export type CreateReaction = z.infer<typeof createReactionSchema>;
export type PostMedia = z.infer<typeof postMediaSchema>;
