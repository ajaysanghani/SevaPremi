'use server';

import { createClient } from '@/lib/supabase/server';
import { featureRequestInput } from '@sevapremi/validators';

// ── Types ─────────────────────────────────────────────────────────────────────

export type SubmitResult = { ok: true; id: string } | { ok: false; error: string; field?: string };

export type VoteResult = { ok: true; voted: boolean } | { ok: false; error: string };

// ── Submit a new feature request ──────────────────────────────────────────────

export async function submitFeatureRequest(input: unknown): Promise<SubmitResult> {
  const parsed = featureRequestInput.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return {
      ok: false,
      error: first?.message ?? 'Invalid input.',
      field: String(first?.path[0] ?? ''),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: 'You must be signed in to submit a feature request.' };
  }

  const { data, error } = await supabase
    .from('feature_requests')
    .insert({
      title: parsed.data.title,
      body: parsed.data.body,
      locale: 'en',
      requester_id: user.id,
    })
    .select('id')
    .single();

  if (error || !data) {
    return { ok: false, error: 'Could not submit your request. Please try again.' };
  }

  return { ok: true, id: data.id };
}

// ── Toggle vote ───────────────────────────────────────────────────────────────

export async function toggleVote(featureRequestId: string): Promise<VoteResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: 'You must be signed in to vote.' };
  }

  // Check if the user has already voted
  const { data: existing } = await supabase
    .from('feature_request_votes')
    .select('feature_request_id')
    .eq('feature_request_id', featureRequestId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing) {
    // Retract vote
    const { error } = await supabase
      .from('feature_request_votes')
      .delete()
      .eq('feature_request_id', featureRequestId)
      .eq('user_id', user.id);
    if (error) return { ok: false, error: 'Could not retract vote.' };
    return { ok: true, voted: false };
  } else {
    // Cast vote
    const { error } = await supabase
      .from('feature_request_votes')
      .insert({ feature_request_id: featureRequestId, user_id: user.id });
    if (error) return { ok: false, error: 'Could not cast vote.' };
    return { ok: true, voted: true };
  }
}
