'use server';

import { portfolioItemDeleteInput, portfolioItemSaveInput } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { revalidateOwnProfile } from './profile-revalidate';

// portfolio_items actions (P4 Slice H, ADR 020) — owner-only per-item saves
// from /u/[username]. Rows are addressed by their own uuid: insert when the
// editor sends no id, update (scoped to the caller's own rows) when it does.
// RLS is the boundary: every write is scoped to auth.uid(), and the DB cap
// trigger (20 items) backstops the client-side Add gate.

export type PortfolioActionResult = { ok: true } | { ok: false; error: string };

const MISSING_ROW_ERROR = 'That portfolio item was not found. Refresh and try again.';
const GENERIC_ERROR = 'Could not save your portfolio item. Please try again.';
const CAP_ERROR = 'Your portfolio is full (20 items). Remove one to add another.';

export async function savePortfolioItem(
  locale: string,
  input: unknown,
): Promise<PortfolioActionResult> {
  const parsed = portfolioItemSaveInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in.' };

  const row = {
    kind: parsed.data.kind,
    title: parsed.data.title,
    description: parsed.data.description ?? null,
    url: parsed.data.url ?? null,
    happened_on: parsed.data.happened_on ?? null,
    visibility: parsed.data.visibility,
  };

  if (parsed.data.id) {
    const { data: updatedRows, error } = await supabase
      .from('portfolio_items')
      .update(row)
      .eq('id', parsed.data.id)
      .eq('profile_id', user.id)
      .select('id');
    if (error) return { ok: false, error: GENERIC_ERROR };
    if (!updatedRows || updatedRows.length === 0) return { ok: false, error: MISSING_ROW_ERROR };
  } else {
    const { error } = await supabase
      .from('portfolio_items')
      .insert({ ...row, profile_id: user.id });
    if (error) {
      return {
        ok: false,
        error: error.message.includes('portfolio is limited') ? CAP_ERROR : GENERIC_ERROR,
      };
    }
  }

  await revalidateOwnProfile(supabase, locale, user.id);
  return { ok: true };
}

export async function deletePortfolioItem(
  locale: string,
  input: unknown,
): Promise<PortfolioActionResult> {
  const parsed = portfolioItemDeleteInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in.' };

  const { data: deletedRows, error } = await supabase
    .from('portfolio_items')
    .delete()
    .eq('id', parsed.data.id)
    .eq('profile_id', user.id)
    .select('id');
  if (error) return { ok: false, error: 'Could not remove the item. Please try again.' };
  if (!deletedRows || deletedRows.length === 0) return { ok: false, error: MISSING_ROW_ERROR };

  await revalidateOwnProfile(supabase, locale, user.id);
  return { ok: true };
}
