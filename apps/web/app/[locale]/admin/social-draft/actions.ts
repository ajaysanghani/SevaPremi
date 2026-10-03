'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { isContentAdmin } from '@/lib/auth/roles';
import { draftSocialPosts } from '@sevapremi/ai';
import { track } from '@sevapremi/analytics';

const triggerSchema = z.object({
  story_post_id: z
    .string()
    .uuid()
    .optional()
    .or(z.literal('').transform(() => undefined)),
  story_title: z.string().min(3).max(200),
  story_body_md: z.string().min(20).max(20000),
  locale: z.string().min(2).max(10),
});

export type TriggerResult =
  | { ok: true; suggestion_id: string; cost_usd: number }
  | { ok: false; error: string };

export async function triggerSocialDraft(input: unknown): Promise<TriggerResult> {
  const parsed = triggerSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return { ok: false, error: first?.message ?? 'Invalid input.' };
  }
  const { story_post_id, story_title, story_body_md, locale } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  // The page gate does not protect this action — server actions are
  // independently callable. Re-check editorial role BEFORE spending any AI
  // budget on draftSocialPosts. isContentAdmin covers content_admin +
  // super_admin.
  if (!(await isContentAdmin(supabase, user.id)))
    return { ok: false, error: 'Editorial access required.' };

  const draft = await draftSocialPosts({
    story_post_id: story_post_id ?? null,
    story_title,
    story_body_md,
    locale,
  });

  const admin = await createAdminClient();

  const { data: suggestion, error } = await admin
    .from('ai_suggestions')
    .insert({
      surface: 'social_drafter',
      kind: 'social_post_draft',
      payload_jsonb: {
        instagram_carousel: draft.instagram_carousel,
        x_thread: draft.x_thread,
        linkedin_long: draft.linkedin_long,
      },
      source_entity_type: story_post_id ? 'post' : null,
      source_entity_id: story_post_id ?? null,
      status: 'pending',
      model: draft.model,
      cost_usd: draft.cost_usd.toFixed(6),
    })
    .select('id')
    .single();

  if (error || !suggestion) {
    return { ok: false, error: 'Could not save draft. Please try again.' };
  }

  void admin.from('ai_interactions').insert({
    surface: 'social_drafter',
    model: draft.model,
    input_tokens: draft.input_tokens,
    output_tokens: draft.output_tokens,
    cost_usd: draft.cost_usd.toFixed(6),
    latency_ms: draft.latency_ms,
    source_entity_type: story_post_id ? 'post' : null,
    source_entity_id: story_post_id ?? null,
    actor_id: user.id,
  });

  void track({
    event: 'social_draft_generated',
    locale,
    entity_type: 'ai_suggestion',
    entity_id: suggestion.id,
    stage: 'action',
    viewer_personas: [],
    story_post_id: story_post_id ?? null,
    target_platform: 'multi',
    cost_usd: draft.cost_usd,
    model: draft.model,
  });

  return { ok: true, suggestion_id: suggestion.id, cost_usd: draft.cost_usd };
}
