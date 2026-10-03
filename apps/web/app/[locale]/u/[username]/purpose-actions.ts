'use server';

import { revalidatePath } from 'next/cache';
import { SUPPORTED_LOCALES } from '@sevapremi/i18n';
import {
  purposeFacetData,
  purposeSectionSaveInput,
  purposeVisibilitySaveInput,
  type PurposeFacetData,
  type PurposeSectionSaveInput,
} from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { purposeSectionHasContent, derivePurposeStatus } from '@/lib/profile/purpose';

// Purpose facet actions (P4 Slice D, ADR 018) — owner-only edit-in-place saves
// from /u/[username]. One section per save: read the current row, merge the
// section, revalidate the WHOLE data object, derive row status from the
// visibility map, then write behind an updated_at version check so concurrent
// saves (two tabs) fail loudly instead of losing one write. This file is the
// purpose facet's ONLY writer. 'purpose' never touches personas (ADR 018/008).

export type PurposeActionResult = { ok: true } | { ok: false; error: string };

const STALE_ROW_ERROR = 'Your profile changed in another tab. Refresh and try again.';

type PurposeRow = { status: string; data: unknown; updated_at: string };

type LoadResult =
  | { ok: true; row: PurposeRow | null; username: string | null }
  | { ok: false; error: string };

async function loadOwnPurposeRow(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<LoadResult> {
  const [rowRes, profileRes] = await Promise.all([
    supabase
      .from('profile_facets')
      .select('status, data, updated_at')
      .eq('profile_id', userId)
      .eq('facet_kind', 'purpose')
      .maybeSingle(),
    supabase.from('profiles').select('username').eq('id', userId).maybeSingle(),
  ]);
  if (rowRes.error || profileRes.error) {
    return { ok: false, error: 'Could not load your profile. Please try again.' };
  }
  return {
    ok: true,
    row: (rowRes.data as PurposeRow | null) ?? null,
    username: (profileRes.data?.username as string | null) ?? null,
  };
}

// Stored data must parse strictly on the WRITE path: the tolerant render-time
// fallback would turn one unparseable row (e.g. keys from a rolled-back newer
// schema) into a silent wipe of every other section on the next save.
function parseStoredForWrite(row: PurposeRow | null): PurposeFacetData | null {
  const parsed = purposeFacetData.safeParse(row?.data ?? {});
  return parsed.success ? parsed.data : null;
}

async function writePurposeRow(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  existing: PurposeRow | null,
  merged: PurposeFacetData,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const status = derivePurposeStatus(merged);
  if (existing) {
    // Version check: only update the row we read. 0 rows back = someone else
    // wrote in between (updated_at moved) → surface, never last-writer-wins.
    const { data: updatedRows, error } = await supabase
      .from('profile_facets')
      .update({ status, data: merged })
      .eq('profile_id', userId)
      .eq('facet_kind', 'purpose')
      .eq('updated_at', existing.updated_at)
      .select('profile_id');
    if (error) return { ok: false, error: 'Could not save your profile. Please try again.' };
    if (!updatedRows || updatedRows.length === 0) return { ok: false, error: STALE_ROW_ERROR };
    return { ok: true };
  }
  const { error } = await supabase.from('profile_facets').insert({
    profile_id: userId,
    facet_kind: 'purpose',
    status,
    data: merged,
    created_by: userId,
  });
  // PK conflict = a concurrent first save won the insert race.
  if (error) {
    const conflict = (error as { code?: string }).code === '23505';
    return {
      ok: false,
      error: conflict ? STALE_ROW_ERROR : 'Could not save your profile. Please try again.',
    };
  }
  return { ok: true };
}

// Exhaustive per-arm assignment keeps the section ↔ data-shape correlation the
// discriminated union guarantees (a plain computed key would decorrelate them).
function assignSection(target: PurposeFacetData, saved: PurposeSectionSaveInput): void {
  switch (saved.section) {
    case 'identity_extras':
      target.identity_extras = saved.data;
      break;
    case 'learning':
      target.learning = saved.data;
      break;
    case 'inspirations':
      target.inspirations = saved.data;
      break;
    case 'nature':
      target.nature = saved.data;
      break;
    case 'values':
      target.values = saved.data;
      break;
    case 'lifestyle':
      target.lifestyle = saved.data;
      break;
    case 'wishlist':
      target.wishlist = saved.data;
      break;
    case 'communities_extras':
      target.communities_extras = saved.data;
      break;
  }
}

// The action only ever edits the caller's own row, so the profile path to
// revalidate is derived from the caller's stored username — never from a
// client-supplied argument. locale is validated against the supported list.
function revalidateOwnProfile(locale: string, username: string | null): void {
  if (!(SUPPORTED_LOCALES as readonly string[]).includes(locale)) return;
  if (!username) return;
  revalidatePath(`/${locale}/u/${username}`, 'page');
}

export async function savePurposeSection(
  locale: string,
  input: unknown,
): Promise<PurposeActionResult> {
  const parsed = purposeSectionSaveInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' };
  }
  const { section, show_on_profile: showOnProfile } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in.' };

  const loaded = await loadOwnPurposeRow(supabase, user.id);
  if (!loaded.ok) return { ok: false, error: loaded.error };

  const current = parseStoredForWrite(loaded.row);
  if (current === null) {
    return { ok: false, error: 'Could not read your saved profile safely. Please refresh.' };
  }

  const merged: PurposeFacetData = {
    ...current,
    visibility: { ...current.visibility, [section]: showOnProfile ? 'public' : 'private' },
  };
  assignSection(merged, parsed.data);

  // A cleared-out section disappears entirely (data + toggle) so it renders as
  // the coach card again and can never hold a stale 'public' flag.
  if (!purposeSectionHasContent(merged, section)) {
    delete merged[section];
    delete merged.visibility[section];
  }

  const revalidated = purposeFacetData.safeParse(merged);
  if (!revalidated.success) {
    return { ok: false, error: revalidated.error.issues[0]?.message ?? 'Invalid input.' };
  }

  const written = await writePurposeRow(supabase, user.id, loaded.row, revalidated.data);
  if (!written.ok) return { ok: false, error: written.error };

  revalidateOwnProfile(locale, loaded.username);
  return { ok: true };
}

export async function setPurposeSectionVisibility(
  locale: string,
  input: unknown,
): Promise<PurposeActionResult> {
  const parsed = purposeVisibilitySaveInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' };
  }
  const { section, show_on_profile: showOnProfile } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in.' };

  const loaded = await loadOwnPurposeRow(supabase, user.id);
  if (!loaded.ok) return { ok: false, error: loaded.error };
  if (!loaded.row) return { ok: false, error: 'Save the section first.' };

  const current = parseStoredForWrite(loaded.row);
  if (current === null) {
    return { ok: false, error: 'Could not read your saved profile safely. Please refresh.' };
  }

  const merged: PurposeFacetData = {
    ...current,
    visibility: { ...current.visibility, [section]: showOnProfile ? 'public' : 'private' },
  };

  const written = await writePurposeRow(supabase, user.id, loaded.row, merged);
  if (!written.ok) return { ok: false, error: written.error };

  revalidateOwnProfile(locale, loaded.username);
  return { ok: true };
}
