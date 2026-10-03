'use server';

import { createClient } from '@/lib/supabase/server';
import { interestSchema, commentSchema } from '@sevapremi/validators';

export type ActionResult = { ok: true } | { ok: false; error: string };

// Member interests are personal — managed only by the owner (follower_id =
// auth.uid()), enforced by the user_follows insert/delete RLS policies. Editors
// can edit profile content but not someone else's personal interests.

export async function addInterest(input: unknown): Promise<ActionResult> {
  const parsed = interestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid selection.' };
  }
  const { entityType, entityId } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to update your interests.' };

  const { error } = await supabase.from('user_follows').insert({
    follower_id: user.id,
    entity_type: entityType,
    entity_id: entityId,
  });
  // Ignore duplicate-key (already following) — treat as success.
  if (error && error.code !== '23505') {
    return { ok: false, error: 'Could not add that interest.' };
  }
  return { ok: true };
}

// Visitor comments on a profile. The polymorphic comments RLS (author insert,
// auth_can_see gate) already covers commentable_type='profile' after the widen.
export async function addComment(profileId: string, input: unknown): Promise<ActionResult> {
  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid comment.' };
  }
  if (!profileId || typeof profileId !== 'string') {
    return { ok: false, error: 'Invalid profile.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to comment.' };

  const { error } = await supabase.from('comments').insert({
    commentable_type: 'profile',
    commentable_id: profileId,
    author_id: user.id,
    body_md: parsed.data.body,
  });
  if (error) return { ok: false, error: 'Could not post your comment.' };
  return { ok: true };
}

export async function deleteComment(commentId: string): Promise<ActionResult> {
  if (!commentId || typeof commentId !== 'string') {
    return { ok: false, error: 'Invalid comment.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in.' };

  // Soft-delete own comment. RLS only allows the author to update within
  // 15 minutes of posting — select('id') makes a zero-row match (window
  // passed) a real error instead of a silent no-op.
  const { data: deleted, error } = await supabase
    .from('comments')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', commentId)
    .eq('author_id', user.id)
    .select('id');
  if (error) return { ok: false, error: 'Could not delete your comment.' };
  if (!deleted || deleted.length === 0) {
    return { ok: false, error: 'Comments can only be deleted within 15 minutes of posting.' };
  }
  return { ok: true };
}

// Save / unsave a profile (signed-in visitors). Reactions are free-text
// entity_type; auth_can_see defaults 'profile' to public, so reads work.
export async function toggleProfileSave(
  profileId: string,
): Promise<ActionResult & { saved?: boolean }> {
  if (!profileId || typeof profileId !== 'string') {
    return { ok: false, error: 'Invalid profile.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to save profiles.' };
  if (user.id === profileId) return { ok: false, error: 'You cannot save your own profile.' };

  const match = supabase
    .from('reactions')
    .select('kind')
    .eq('entity_type', 'profile')
    .eq('entity_id', profileId)
    .eq('user_id', user.id)
    .eq('kind', 'save');

  const { data: existing } = await match.maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from('reactions')
      .delete()
      .eq('entity_type', 'profile')
      .eq('entity_id', profileId)
      .eq('user_id', user.id)
      .eq('kind', 'save');
    if (error) return { ok: false, error: 'Could not update.' };
    return { ok: true, saved: false };
  }

  const { error } = await supabase.from('reactions').insert({
    entity_type: 'profile',
    entity_id: profileId,
    user_id: user.id,
    kind: 'save',
  });
  if (error && error.code !== '23505') return { ok: false, error: 'Could not save.' };
  return { ok: true, saved: true };
}

// Follow / unfollow a member (signed-in visitors). user_follows entity_type
// 'profile' is owner-managed (follower_id = auth.uid()) and stays private —
// follows power notifications/matching, not public display.
export async function toggleProfileFollow(
  profileId: string,
): Promise<ActionResult & { following?: boolean }> {
  if (!profileId || typeof profileId !== 'string') {
    return { ok: false, error: 'Invalid profile.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to follow members.' };
  if (user.id === profileId) return { ok: false, error: 'You cannot follow yourself.' };

  const { data: existing } = await supabase
    .from('user_follows')
    .select('entity_id')
    .eq('follower_id', user.id)
    .eq('entity_type', 'profile')
    .eq('entity_id', profileId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from('user_follows')
      .delete()
      .eq('follower_id', user.id)
      .eq('entity_type', 'profile')
      .eq('entity_id', profileId);
    if (error) return { ok: false, error: 'Could not update.' };
    return { ok: true, following: false };
  }

  const { error } = await supabase.from('user_follows').insert({
    follower_id: user.id,
    entity_type: 'profile',
    entity_id: profileId,
  });
  if (error && error.code !== '23505') return { ok: false, error: 'Could not follow.' };
  return { ok: true, following: true };
}

export async function removeInterest(input: unknown): Promise<ActionResult> {
  const parsed = interestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid selection.' };
  }
  const { entityType, entityId } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to update your interests.' };

  const { error } = await supabase
    .from('user_follows')
    .delete()
    .eq('follower_id', user.id)
    .eq('entity_type', entityType)
    .eq('entity_id', entityId);

  if (error) return { ok: false, error: 'Could not remove that interest.' };
  return { ok: true };
}
