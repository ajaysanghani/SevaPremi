'use server';

import { revalidatePath } from 'next/cache';
import { track } from '@sevapremi/analytics';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { isContentAdmin, isSuperAdmin } from '@/lib/auth/roles';
import {
  blueprintSectionUpsertInput,
  isPremiumSectionKey,
  attachProblemBlueprintInput,
  detachProblemBlueprintInput,
} from '@sevapremi/validators';

export type SaveSectionResult = { ok: true } | { ok: false; error: string };
export type CurateProblemResult = { ok: true } | { ok: false; error: string };

// saveSection — upsert one blueprint_sections row from the /[slug]/edit editor.
// RLS (blueprint_sections_insert/update) is the real gate: parent-content author OR
// verifier/editorial. We mirror that here for a clean error + an audit_log row on a
// non-owner (editorial) edit, reusing the P3.1 Slice 2b edit-any pattern.
export async function saveSection(
  input: unknown,
  slug: string,
  locale: string,
): Promise<SaveSectionResult> {
  const parsed = blueprintSectionUpsertInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid section.' };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in to edit a blueprint.' };

  const { data: content } = await supabase
    .from('content')
    .select('id, author_id')
    .eq('id', data.blueprint_content_id)
    .eq('type', 'solution_blueprint')
    .maybeSingle();
  if (!content) return { ok: false, error: 'Blueprint not found.' };

  const isAuthor = content.author_id === user.id;
  const editorial = isAuthor
    ? false
    : (await isContentAdmin(supabase, user.id)) || (await isSuperAdmin(supabase, user.id));
  if (!isAuthor && !editorial) {
    return { ok: false, error: 'You can only edit your own blueprint.' };
  }

  const isPremium = data.is_premium ?? isPremiumSectionKey(data.section_key);

  const { error: upsertErr } = await supabase.from('blueprint_sections').upsert(
    {
      blueprint_content_id: data.blueprint_content_id,
      section_key: data.section_key,
      block_kind: data.block_kind,
      body_md: data.body_md,
      data: data.data,
      status: data.status,
      is_premium: isPremium,
      position: data.position,
      created_by: user.id,
    },
    { onConflict: 'blueprint_content_id,section_key' },
  );
  if (upsertErr) {
    return { ok: false, error: 'Could not save the section. Please try again.' };
  }

  if (editorial) {
    const admin = await createAdminClient();
    void admin.from('audit_log').insert({
      entity_type: 'solution_blueprint',
      entity_id: data.blueprint_content_id,
      event: 'blueprint_section_edited_by_editorial',
      actor_id: user.id,
      payload_jsonb: { slug, section_key: data.section_key },
    });
  }

  void track({
    event: 'blueprint_section_saved',
    locale,
    entity_type: 'solution_blueprint',
    entity_id: data.blueprint_content_id,
    stage: 'solution_authored',
    viewer_personas: [],
  });

  revalidatePath(`/${locale}/solution-blueprints/${slug}`, 'page');
  revalidatePath(`/${locale}/solution-blueprints/${slug}/edit`, 'page');
  return { ok: true };
}

// attachProblemBlueprint — link a problem (by slug) to this blueprint (P3.13 Slice 5).
// "Problems this blueprint addresses" curation from the editor. RLS
// (problem_solution_blueprints_insert) gates blueprint/problem author OR editorial.
export async function attachProblemBlueprint(
  input: unknown,
  blueprintSlug: string,
  locale: string,
): Promise<CurateProblemResult> {
  const parsed = attachProblemBlueprintInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in.' };

  const { data: bp } = await supabase
    .from('content')
    .select('id, author_id')
    .eq('id', data.blueprintContentId)
    .eq('type', 'solution_blueprint')
    .maybeSingle();
  if (!bp) return { ok: false, error: 'Blueprint not found.' };
  const canCurate =
    bp.author_id === user.id ||
    (await isContentAdmin(supabase, user.id)) ||
    (await isSuperAdmin(supabase, user.id));
  if (!canCurate) return { ok: false, error: 'You can only curate your own blueprint.' };

  const { data: problem } = await supabase
    .from('content')
    .select('id')
    .eq('slug', data.problemSlug)
    .eq('type', 'problem')
    .maybeSingle();
  if (!problem) return { ok: false, error: `No problem found with slug "${data.problemSlug}".` };

  const { error: insertErr } = await supabase.from('problem_solution_blueprints').insert({
    problem_content_id: problem.id,
    blueprint_content_id: data.blueprintContentId,
    role: data.role,
    position: data.position,
    added_by: user.id,
  });
  if (insertErr?.code === '23505') {
    return { ok: false, error: 'This problem is already linked to the blueprint.' };
  }
  if (insertErr) return { ok: false, error: 'Could not link the problem. Please try again.' };

  revalidatePath(`/${locale}/solution-blueprints/${blueprintSlug}`, 'page');
  revalidatePath(`/${locale}/solution-blueprints/${blueprintSlug}/edit`, 'page');
  return { ok: true };
}

// detachProblemBlueprint — remove a problem ↔ blueprint link. RLS
// (problem_solution_blueprints_delete) gates blueprint/problem author OR editorial.
export async function detachProblemBlueprint(
  input: unknown,
  blueprintSlug: string,
  locale: string,
): Promise<CurateProblemResult> {
  const parsed = detachProblemBlueprintInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in.' };

  const { error: delErr } = await supabase
    .from('problem_solution_blueprints')
    .delete()
    .eq('problem_content_id', data.problemContentId)
    .eq('blueprint_content_id', data.blueprintContentId);
  if (delErr) return { ok: false, error: 'Could not unlink the problem.' };

  revalidatePath(`/${locale}/solution-blueprints/${blueprintSlug}`, 'page');
  revalidatePath(`/${locale}/solution-blueprints/${blueprintSlug}/edit`, 'page');
  return { ok: true };
}
