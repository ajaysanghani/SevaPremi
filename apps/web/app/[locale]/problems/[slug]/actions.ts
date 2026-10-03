'use server';

import { createClient } from '@/lib/supabase/server';
import { track } from '@sevapremi/analytics';
import { submitIdeaSchema } from '@sevapremi/validators';

export type SubmitIdeaResult =
  | { ok: true; ideaSlug: string }
  | { ok: false; error: string; field?: string };

function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 8);
  return base ? `${base}-${suffix}` : `idea-${suffix}`;
}

export async function submitIdea(
  formData: { parentProblemId: string; summaryMd: string },
  locale: string,
): Promise<SubmitIdeaResult> {
  const parsed = submitIdeaSchema.safeParse(formData);
  if (!parsed.success) {
    const first = parsed.error.errors[0] ?? { message: 'invalid_input', path: [] };
    return { ok: false, error: first.message, field: String(first.path[0] ?? '') };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'auth_required' };

  const { parentProblemId, summaryMd } = parsed.data;

  // Verify parent problem is visible
  const { data: parent } = await supabase
    .from('content')
    .select('id, type, visibility, moderation_state')
    .eq('id', parentProblemId)
    .eq('type', 'problem')
    .eq('visibility', 'public')
    .in('moderation_state', ['visible', 'under_review'])
    .single();

  if (!parent) return { ok: false, error: 'problem_not_found' };

  // Extract a brief title from the first line of summary
  const firstLine = (summaryMd.split('\n')[0] ?? '').replace(/[*#`]/g, '').trim();
  const title = firstLine.length > 5 ? firstLine.slice(0, 120) : 'Idea';
  const slug = slugify(title);

  const { data: post, error: postError } = await supabase
    .from('content')
    .insert({
      type: 'idea',
      slug,
      author_id: user.id,
      source_lang: locale,
      source_modality: 'text',
      visibility: 'public',
    })
    .select('id')
    .single();

  if (postError || !post) {
    return { ok: false, error: postError?.message ?? 'insert_failed' };
  }

  // Insert post_i18n row
  await supabase.from('content_i18n').insert({
    content_id: post.id,
    locale,
    title,
    body_md: summaryMd,
  });

  // Insert idea_details — trigger validates parent type=problem
  const { error: detailError } = await supabase.from('idea_details').insert({
    content_id: post.id,
    parent_problem_id: parentProblemId,
    summary_md: summaryMd,
  });

  if (detailError) {
    // Roll back the orphaned content row
    await supabase.from('content').delete().eq('id', post.id);
    return { ok: false, error: detailError.message };
  }

  await track({
    event: 'idea_submitted',
    parent_problem_id: parentProblemId,
    locale,
    entity_type: 'post',
    entity_id: post.id,
    stage: 'idea',
    viewer_personas: [],
  });

  return { ok: true, ideaSlug: slug };
}
