'use server';

import {
  memberOpportunityDeleteInput,
  memberOpportunitySaveInput,
  memberOpportunityStatusInput,
} from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { revalidateOwnProfile } from './profile-revalidate';

// member_opportunities actions (P4 Slice G, ADR 019) — owner-only per-item
// saves from /u/[username]. Rows are addressed by (own uid, seeking_kind);
// each item is one small row, so whole-item writes are safe without the
// purpose facet's jsonb merge machinery. RLS is the boundary: every write is
// scoped to auth.uid(), and this file never touches status on a save (new
// rows get the DB default 'active'; flips go through the status action).

export type OpportunityActionResult = { ok: true } | { ok: false; error: string };

const MISSING_ROW_ERROR = 'That opportunity was not found. Refresh and try again.';
const GENERIC_ERROR = 'Could not save your opportunity. Please try again.';

export async function saveMemberOpportunity(
  locale: string,
  input: unknown,
): Promise<OpportunityActionResult> {
  const parsed = memberOpportunitySaveInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in.' };

  const { error } = await supabase.from('member_opportunities').upsert(
    {
      profile_id: user.id,
      seeking_kind: parsed.data.seeking_kind,
      description: parsed.data.description,
      visibility: parsed.data.visibility,
    },
    { onConflict: 'profile_id,seeking_kind' },
  );
  if (error) return { ok: false, error: GENERIC_ERROR };

  await revalidateOwnProfile(supabase, locale, user.id);
  return { ok: true };
}

export async function setMemberOpportunityStatus(
  locale: string,
  input: unknown,
): Promise<OpportunityActionResult> {
  const parsed = memberOpportunityStatusInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in.' };

  const { data: updatedRows, error } = await supabase
    .from('member_opportunities')
    .update({ status: parsed.data.status })
    .eq('profile_id', user.id)
    .eq('seeking_kind', parsed.data.seeking_kind)
    .select('profile_id');
  if (error) return { ok: false, error: GENERIC_ERROR };
  if (!updatedRows || updatedRows.length === 0) return { ok: false, error: MISSING_ROW_ERROR };

  await revalidateOwnProfile(supabase, locale, user.id);
  return { ok: true };
}

export async function deleteMemberOpportunity(
  locale: string,
  input: unknown,
): Promise<OpportunityActionResult> {
  const parsed = memberOpportunityDeleteInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in.' };

  const { data: deletedRows, error } = await supabase
    .from('member_opportunities')
    .delete()
    .eq('profile_id', user.id)
    .eq('seeking_kind', parsed.data.seeking_kind)
    .select('profile_id');
  if (error) return { ok: false, error: 'Could not remove the opportunity. Please try again.' };
  if (!deletedRows || deletedRows.length === 0) return { ok: false, error: MISSING_ROW_ERROR };

  await revalidateOwnProfile(supabase, locale, user.id);
  return { ok: true };
}
