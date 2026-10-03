'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  addMissionCommentInput,
  addMissionReactionInput,
  fundMissionInput,
  followMissionInput,
  removeMissionReactionInput,
} from '@sevapremi/validators';

export type ActionResult = { ok: true } | { ok: false; error: string };
export type FundMissionResult = { ok: true } | { ok: false; error: string };

// ---------------------------------------------------------------------------
// fundMission — non-custody donation referral (rule 6)
// Records the user's intent to fund. SevaPremi never holds funds.
// ---------------------------------------------------------------------------
export async function fundMission(
  missionId: string,
  ngoStakeholderId: string,
): Promise<FundMissionResult> {
  const parsed = fundMissionInput.safeParse({ missionId, ngoStakeholderId });
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: 'Sign in to fund this Mission.' };

  const { data: missionRow } = await supabase
    .from('missions')
    .select('owner_profile_id, created_by')
    .eq('id', parsed.data.missionId)
    .maybeSingle();

  if (
    missionRow &&
    (missionRow.owner_profile_id === user.id || missionRow.created_by === user.id)
  ) {
    return { ok: false, error: 'You cannot fund a Mission you own.' };
  }

  const { error } = await supabase.from('donation_referrals').insert({
    referrer_id: user.id,
    ngo_stakeholder_id: parsed.data.ngoStakeholderId,
    entity_type: 'mission',
    entity_id: parsed.data.missionId,
    status: 'referred',
  });

  if (error) return { ok: false, error: 'Could not record referral. Please try again.' };

  revalidateTag('missions-list');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// followMission / unfollowMission
// ---------------------------------------------------------------------------
export async function followMission(missionId: string, missionSlug: string): Promise<ActionResult> {
  const parsed = followMissionInput.safeParse({ missionId });
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to follow missions.' };

  const { error } = await supabase
    .from('user_follows')
    .upsert(
      { follower_id: user.id, entity_type: 'mission', entity_id: parsed.data.missionId },
      { onConflict: 'follower_id,entity_type,entity_id', ignoreDuplicates: true },
    );
  if (error) return { ok: false, error: 'Could not follow mission.' };

  revalidatePath(`/[locale]/missions/${missionSlug}`, 'page');
  return { ok: true };
}

export async function unfollowMission(
  missionId: string,
  missionSlug: string,
): Promise<ActionResult> {
  const parsed = followMissionInput.safeParse({ missionId });
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in.' };

  const { error } = await supabase
    .from('user_follows')
    .delete()
    .eq('follower_id', user.id)
    .eq('entity_type', 'mission')
    .eq('entity_id', parsed.data.missionId);
  if (error) return { ok: false, error: 'Could not unfollow.' };

  revalidatePath(`/[locale]/missions/${missionSlug}`, 'page');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// addMissionComment
// Comments insert as 'visible'; an ai_suggestions record is created for
// moderation awareness (rule 3 — human is the final actor, AI only suggests).
// ---------------------------------------------------------------------------
export async function addMissionComment(
  missionId: string,
  missionSlug: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = addMissionCommentInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to comment.' };

  const { data: comment, error: commentErr } = await supabase
    .from('comments')
    .insert({
      commentable_type: 'mission',
      commentable_id: missionId,
      author_id: user.id,
      body_md: parsed.data.bodyMd,
      parent_comment_id: parsed.data.parentCommentId ?? null,
      moderation_state: 'visible',
    })
    .select('id')
    .single();

  if (commentErr || !comment) return { ok: false, error: 'Could not save comment.' };

  // AI screening record — non-blocking; human reviews and takes action if needed (rule 3).
  await supabase.from('ai_suggestions').insert({
    kind: 'comment_screen',
    entity_type: 'mission',
    entity_id: comment.id as string,
    proposed_data: JSON.stringify({ body_md: parsed.data.bodyMd, mission_id: missionId }),
    status: 'pending',
  });

  revalidatePath(`/[locale]/missions/${missionSlug}`, 'page');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// addMissionReaction / removeMissionReaction
// ---------------------------------------------------------------------------
export async function addMissionReaction(
  missionId: string,
  missionSlug: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = addMissionReactionInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid reaction.' };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to react.' };

  const { error } = await supabase
    .from('reactions')
    .upsert(
      { entity_type: 'mission', entity_id: missionId, user_id: user.id, kind: parsed.data.kind },
      { onConflict: 'entity_type,entity_id,user_id,kind', ignoreDuplicates: true },
    );
  if (error) return { ok: false, error: 'Could not save reaction.' };

  revalidatePath(`/[locale]/missions/${missionSlug}`, 'page');
  return { ok: true };
}

export async function removeMissionReaction(
  missionId: string,
  missionSlug: string,
  kind: string,
): Promise<ActionResult> {
  const parsed = removeMissionReactionInput.safeParse({ missionId, kind });
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in.' };

  const { error } = await supabase
    .from('reactions')
    .delete()
    .eq('entity_type', 'mission')
    .eq('entity_id', parsed.data.missionId)
    .eq('user_id', user.id)
    .eq('kind', parsed.data.kind);
  if (error) return { ok: false, error: 'Could not remove reaction.' };

  revalidatePath(`/[locale]/missions/${missionSlug}`, 'page');
  return { ok: true };
}
