'use server';

import { createClient } from '@/lib/supabase/server';
import { interestSchema } from '@sevapremi/validators';

export type ToggleFollowResult = { ok: true; following: boolean } | { ok: false; error: string };

// Follow or unfollow a hub entity (locality | category | tag).
// Reuses the user_follows table + interestSchema — same rows that power
// profile interests; entity_follow_counts view aggregates them for the hub header.
export async function toggleEntityFollow(
  entityType: 'locality' | 'category' | 'tag',
  entityId: string,
): Promise<ToggleFollowResult> {
  const parsed = interestSchema.safeParse({ entityType, entityId });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid entity.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to follow.' };

  const { data: existing } = await supabase
    .from('user_follows')
    .select('entity_id')
    .eq('follower_id', user.id)
    .eq('entity_type', entityType)
    .eq('entity_id', entityId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from('user_follows')
      .delete()
      .eq('follower_id', user.id)
      .eq('entity_type', entityType)
      .eq('entity_id', entityId);
    if (error) return { ok: false, error: 'Could not unfollow.' };
    return { ok: true, following: false };
  }

  const { error } = await supabase.from('user_follows').insert({
    follower_id: user.id,
    entity_type: entityType,
    entity_id: entityId,
  });
  if (error && error.code !== '23505') return { ok: false, error: 'Could not follow.' };
  return { ok: true, following: true };
}
