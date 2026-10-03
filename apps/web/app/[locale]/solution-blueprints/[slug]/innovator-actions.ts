'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { blueprintInnovatorInput, type ListedInnovatorResult } from '@sevapremi/validators';

const uuidSchema = z.string().uuid('Must be a valid UUID');

type ActionResult = { ok: true } | { ok: false; error: string };

export async function addInnovator(
  blueprintContentId: unknown,
  blueprintSlug: string,
  locale: string,
  rawInnovatorId: unknown,
): Promise<ActionResult> {
  const contentIdParsed = uuidSchema.safeParse(blueprintContentId);
  if (!contentIdParsed.success) return { ok: false, error: 'Invalid blueprint ID.' };
  const parsed = blueprintInnovatorInput.safeParse({ innovator_profile_id: rawInnovatorId });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }
  const contentId = contentIdParsed.data;
  const { innovator_profile_id } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to manage innovator credits.' };

  // RLS enforces: caller is the blueprint author AND the target has a listed
  // innovator facet. A failure here surfaces as a permission error.
  const { error: insertError } = await supabase.from('blueprint_innovators').insert({
    blueprint_content_id: contentId,
    innovator_profile_id,
    added_by: user.id,
  });
  if (insertError) return { ok: false, error: insertError.message };

  revalidatePath(`/${locale}/solution-blueprints/${blueprintSlug}`);
  return { ok: true };
}

export async function removeInnovator(
  blueprintContentId: unknown,
  blueprintSlug: string,
  locale: string,
  rawInnovatorId: unknown,
): Promise<ActionResult> {
  const contentIdParsed = uuidSchema.safeParse(blueprintContentId);
  if (!contentIdParsed.success) return { ok: false, error: 'Invalid blueprint ID.' };
  const parsed = blueprintInnovatorInput.safeParse({ innovator_profile_id: rawInnovatorId });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }
  const contentId = contentIdParsed.data;
  const { innovator_profile_id } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to manage innovator credits.' };

  const { error } = await supabase
    .from('blueprint_innovators')
    .delete()
    .eq('blueprint_content_id', contentId)
    .eq('innovator_profile_id', innovator_profile_id);
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/${locale}/solution-blueprints/${blueprintSlug}`);
  return { ok: true };
}

export async function searchListedInnovators(query: string): Promise<ListedInnovatorResult[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];

  const supabase = await createClient();
  // Listed innovators are few; fetch the set and filter in JS so we can match on
  // the venture name (which lives in the data jsonb, not a top-level column).
  const { data } = await supabase
    .from('profile_facets')
    .select('profile_id, headline, data, profiles!inner(username, display_name)')
    .eq('facet_kind', 'innovator')
    .eq('status', 'listed')
    .limit(80);

  type Row = {
    profile_id: string;
    headline: string | null;
    data: Record<string, unknown> | null;
    profiles:
      | { username: string; display_name: string | null }
      | { username: string; display_name: string | null }[]
      | null;
  };
  const rows = (data ?? []) as unknown as Row[];

  return rows
    .map((r) => {
      const prof = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
      const ventureName = ((r.data?.venture_name as string | null) ?? null)?.trim() || null;
      return {
        profile_id: r.profile_id,
        username: prof?.username ?? '',
        display_name: prof?.display_name ?? null,
        headline: r.headline,
        venture_name: ventureName,
      };
    })
    .filter((r) => {
      if (!r.username) return false;
      const hay = [r.username, r.display_name, r.venture_name]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    })
    .slice(0, 10);
}
