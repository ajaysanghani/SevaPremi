'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { blueprintNgoOptionInput, type VerifiedNgoResult } from '@sevapremi/validators';

const uuidSchema = z.string().uuid('Must be a valid UUID');

type ActionResult = { ok: true } | { ok: false; error: string };

export async function addNgoOption(
  blueprintContentId: unknown,
  blueprintSlug: string,
  locale: string,
  rawStakeholderId: unknown,
): Promise<ActionResult> {
  const contentIdParsed = uuidSchema.safeParse(blueprintContentId);
  if (!contentIdParsed.success) {
    return { ok: false, error: 'Invalid blueprint ID.' };
  }
  const parsed = blueprintNgoOptionInput.safeParse({ stakeholder_id: rawStakeholderId });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }
  const { stakeholder_id } = parsed.data;
  const contentId = contentIdParsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to manage NGO designations.' };

  const { error: insertError } = await supabase.from('blueprint_ngo_options').insert({
    blueprint_content_id: contentId,
    stakeholder_id,
    added_by: user.id,
  });
  if (insertError) return { ok: false, error: insertError.message };

  // Credit the NGO in the entity_stakeholders graph (best-effort; non-fatal if
  // the row already exists — the designation table is the source of truth).
  await supabase.from('entity_stakeholders').upsert(
    {
      entity_type: 'content',
      entity_id: contentId,
      stakeholder_id,
      relation: 'supporter',
      added_by: user.id,
    },
    { onConflict: 'entity_type,entity_id,stakeholder_id,relation', ignoreDuplicates: true },
  );

  revalidatePath(`/${locale}/solution-blueprints/${blueprintSlug}`);
  return { ok: true };
}

export async function removeNgoOption(
  blueprintContentId: unknown,
  blueprintSlug: string,
  locale: string,
  rawStakeholderId: unknown,
): Promise<ActionResult> {
  const contentIdParsed = uuidSchema.safeParse(blueprintContentId);
  if (!contentIdParsed.success) return { ok: false, error: 'Invalid blueprint ID.' };
  const parsed = blueprintNgoOptionInput.safeParse({ stakeholder_id: rawStakeholderId });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }
  const contentId = contentIdParsed.data;
  const { stakeholder_id } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to manage NGO designations.' };

  const { error } = await supabase
    .from('blueprint_ngo_options')
    .delete()
    .eq('blueprint_content_id', contentId)
    .eq('stakeholder_id', stakeholder_id);
  if (error) return { ok: false, error: error.message };

  // Remove the entity_stakeholders credit row (best-effort; non-fatal if missing).
  await supabase
    .from('entity_stakeholders')
    .delete()
    .eq('entity_type', 'content')
    .eq('entity_id', contentId)
    .eq('stakeholder_id', stakeholder_id)
    .eq('relation', 'supporter');

  revalidatePath(`/${locale}/solution-blueprints/${blueprintSlug}`);
  return { ok: true };
}

export async function searchVerifiedNgos(query: string): Promise<VerifiedNgoResult[]> {
  if (!query.trim()) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from('stakeholders')
    .select('id, name, slug, description, state, district')
    .eq('kind', 'ngo')
    .eq('verified', true)
    .is('deleted_at', null)
    .ilike('name', `%${query}%`)
    .limit(10);

  return (data ?? []) as VerifiedNgoResult[];
}
