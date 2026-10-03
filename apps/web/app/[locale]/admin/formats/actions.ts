'use server';

import { z } from 'zod';
import { revalidatePath, revalidateTag } from 'next/cache';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { canAccessAdminUnit, isSuperAdmin } from '@/lib/auth/roles';

export type FormatActionResult = { ok: true } | { ok: false; error: string };

const createFormatSchema = z.object({
  unit: z.enum(['sevamilan', 'swavikas']),
  slug: z.string().regex(/^[a-z0-9-]{2,80}$/, 'Slug must be lowercase, dashes only.'),
  name: z.string().trim().min(2).max(120),
  tagline: z.string().trim().max(160).optional(),
  descriptionMd: z.string().trim().max(2000).optional(),
  icon: z.string().trim().max(40).optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

const setStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['draft', 'active', 'archived']),
});

async function gateModerator() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null as null };
  const allowed =
    (await isSuperAdmin(supabase, user.id)) ||
    (await canAccessAdminUnit(supabase, 'sevamilan')) ||
    (await canAccessAdminUnit(supabase, 'swavikas'));
  return { supabase, user: allowed ? user : null };
}

export async function createFormat(input: unknown): Promise<FormatActionResult> {
  const parsed = createFormatSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Please check the form.' };
  }
  const { supabase, user } = await gateModerator();
  if (!user) return { ok: false, error: 'Not authorised.' };

  const d = parsed.data;
  // RLS (can_moderate() + created_by = auth.uid()) is the real write gate.
  const { data: row, error } = await supabase
    .from('circle_formats')
    .insert({
      unit: d.unit,
      slug: d.slug,
      name: d.name,
      tagline: d.tagline ?? null,
      description_md: d.descriptionMd ?? null,
      icon: d.icon ?? null,
      sort_order: d.sortOrder,
      status: 'active',
      created_by: user.id,
    })
    .select('id')
    .single();
  if (error || !row) {
    console.error('[admin/formats] create failed', error);
    return { ok: false, error: 'Could not create the format (slug may already exist).' };
  }

  const admin = await createAdminClient();
  await admin.from('audit_log').insert({
    entity_type: 'circle_formats',
    entity_id: row.id,
    event: 'format_create',
    actor_id: user.id,
    payload_jsonb: { unit: d.unit, slug: d.slug, name: d.name },
    created_at: new Date().toISOString(),
  });

  revalidateTag('circle-formats');
  revalidatePath('/[locale]/admin/formats', 'page');
  return { ok: true };
}

export async function setFormatStatus(input: unknown): Promise<FormatActionResult> {
  const parsed = setStatusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };
  const { supabase, user } = await gateModerator();
  if (!user) return { ok: false, error: 'Not authorised.' };

  const { error } = await supabase
    .from('circle_formats')
    .update({ status: parsed.data.status })
    .eq('id', parsed.data.id);
  if (error) {
    console.error('[admin/formats] status update failed', error);
    return { ok: false, error: 'Could not update status.' };
  }

  const admin = await createAdminClient();
  await admin.from('audit_log').insert({
    entity_type: 'circle_formats',
    entity_id: parsed.data.id,
    event: 'format_status',
    actor_id: user.id,
    payload_jsonb: { status: parsed.data.status },
    created_at: new Date().toISOString(),
  });

  revalidateTag('circle-formats');
  revalidatePath('/[locale]/admin/formats', 'page');
  return { ok: true };
}
