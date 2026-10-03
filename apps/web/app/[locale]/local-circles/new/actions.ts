'use server';

import { z } from 'zod';
import { revalidatePath, revalidateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

const startCircleSchema = z.object({
  formatId: z.string().uuid(),
  name: z.string().trim().min(3).max(120),
  localityId: z.string().uuid(),
  descriptionMd: z.string().trim().max(2000).optional(),
});

export type StartCircleResult = { ok: true; slug: string } | { ok: false; error: string };

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 8);
}

/** Open authoring: any signed-in member can start a chapter of a format. */
export async function startCircle(input: unknown): Promise<StartCircleResult> {
  const parsed = startCircleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Please check the form.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please sign in to start a circle.' };

  const { formatId, name, localityId, descriptionMd } = parsed.data;

  const { data: fmt } = await supabase
    .from('circle_formats')
    .select('id')
    .eq('id', formatId)
    .eq('status', 'active')
    .is('deleted_at', null)
    .maybeSingle();
  if (!fmt) return { ok: false, error: 'That format is not available.' };

  const slug = `${slugify(name) || 'circle'}-${randomSuffix()}`;

  // RLS (local_circles_insert: created_by = auth.uid()) is the real gate.
  const { error } = await supabase.from('local_circles').insert({
    slug,
    name,
    description_md: descriptionMd ?? null,
    locality_id: localityId,
    format_id: formatId,
    is_active: true,
    created_by: user.id,
  });
  if (error) {
    console.error('[start-circle] insert failed', error);
    return { ok: false, error: 'Could not start the circle. Please try again.' };
  }

  revalidateTag('circle-formats');
  revalidatePath('/[locale]/local-circles', 'page');
  return { ok: true, slug };
}
