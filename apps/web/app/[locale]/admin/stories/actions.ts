'use server';

import { revalidatePath } from 'next/cache';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { moderateStoryInput } from '@sevapremi/validators';

export type StoryModerationResult = { ok: true } | { ok: false; error: string };

async function isStoryModerator(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from('platform_roles')
    .select('role')
    .eq('user_id', userId)
    .is('revoked_at', null)
    .in('role', ['super_admin', 'content_admin', 'moderator'])
    .limit(1);
  return (data ?? []).length > 0;
}

// moderateStory — approve (visible) or reject/hide (hidden) a user story.
// Writes to audit_log; uses admin client for the log write so RLS doesn't block it.
export async function moderateStory(input: unknown): Promise<StoryModerationResult> {
  const parsed = moderateStoryInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }
  const { contentId, toState, reason } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to moderate stories.' };

  const canModerate = await isStoryModerator(supabase, user.id);
  if (!canModerate) return { ok: false, error: 'Insufficient permissions.' };

  // Fetch current state for audit log
  const { data: current } = await supabase
    .from('content')
    .select('id, slug, moderation_state')
    .eq('id', contentId)
    .eq('type', 'story')
    .maybeSingle();

  if (!current) return { ok: false, error: 'Story not found.' };

  const { error: updateErr } = await supabase
    .from('content')
    .update({ moderation_state: toState, updated_at: new Date().toISOString() })
    .eq('id', contentId)
    .eq('type', 'story');

  if (updateErr) return { ok: false, error: 'Could not update story status.' };

  const admin = await createAdminClient();
  void admin.from('audit_log').insert({
    actor_id: user.id,
    action: toState === 'visible' ? 'story_approved' : 'story_hidden',
    entity_type: 'content',
    entity_id: contentId,
    before: { moderation_state: current.moderation_state },
    after: { moderation_state: toState },
    metadata: { slug: current.slug, reason: reason ?? null },
  });

  revalidatePath('/admin/stories');
  revalidatePath('/stories');

  return { ok: true };
}
