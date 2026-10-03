import { z } from 'zod';

/** Optional State / District / radius filters parsed from the URL searchParams. */
export const chapterFilterSchema = z.object({
  state: z
    .string()
    .regex(/^[a-z0-9-]{1,80}$/)
    .optional(),
  district: z
    .string()
    .regex(/^[a-z0-9-]{1,80}$/)
    .optional(),
  radius: z.coerce.number().int().positive().max(2000).optional(), // km
});

export type ChapterFilterParams = z.infer<typeof chapterFilterSchema>;

/** Parse raw Next.js searchParams into validated filters (drops anything invalid). */
export function parseChapterFilters(
  raw: Record<string, string | string[] | undefined>,
): ChapterFilterParams {
  const pick = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const result = chapterFilterSchema.safeParse({
    state: pick(raw.state),
    district: pick(raw.district),
    radius: pick(raw.radius),
  });
  return result.success ? result.data : {};
}
