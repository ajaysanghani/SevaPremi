'use server';

import { revalidateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createProblemSchema } from '@sevapremi/validators';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type DuplicateHint = {
  post_id: string;
  slug: string;
  title: string;
  score: number;
};

export type CreateProblemResult =
  | { ok: true; slug: string }
  | { ok: false; error: string; field?: string }
  | { ok: false; rateLimited: true; retryAfterHours: number }
  | { ok: false; duplicates: DuplicateHint[] };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
  const suffix = Math.random().toString(36).slice(2, 8);
  return base ? `${base}-${suffix}` : suffix;
}

async function isRateLimited(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<{ limited: boolean; retryAfterHours: number }> {
  const { data: tier } = await supabase.rpc('get_user_tier', { p_user_id: userId });
  const userTier: string = tier ?? 'member_free';

  const { data: policy } = await supabase
    .from('rate_limit_policies')
    .select('limit_value, window_sec')
    .eq('tier', userTier)
    .eq('action', 'create_post')
    .maybeSingle();

  if (!policy) return { limited: false, retryAfterHours: 0 };

  const windowMs = policy.window_sec * 1000;
  const since = new Date(Date.now() - windowMs).toISOString();

  const { count } = await supabase
    .from('content')
    .select('*', { count: 'exact', head: true })
    .eq('author_id', userId)
    .gte('created_at', since);

  if ((count ?? 0) >= policy.limit_value) {
    return { limited: true, retryAfterHours: Math.ceil(policy.window_sec / 3600) };
  }

  return { limited: false, retryAfterHours: 0 };
}

// ---------------------------------------------------------------------------
// Server action
// ---------------------------------------------------------------------------

export async function createProblem(
  input: unknown,
  opts: { skipDuplicateCheck?: boolean } = {},
): Promise<CreateProblemResult> {
  // 1. Inject type and validate — slug is server-generated (omitted from input)
  const parsed = createProblemSchema.safeParse({ type: 'problem', ...(input as object) });
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return {
      ok: false,
      error: first?.message ?? 'Invalid input.',
      field: String(first?.path[0] ?? ''),
    };
  }
  const data = parsed.data;

  // 2. Auth check
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: 'You must be signed in to report a problem.' };
  }

  // 3. Rate limit
  const { limited, retryAfterHours } = await isRateLimited(supabase, user.id);
  if (limited) {
    return { ok: false, rateLimited: true, retryAfterHours };
  }

  // 4. Duplicate check via pg_trgm
  if (!opts.skipDuplicateCheck) {
    const { data: dupes, error: dupeErr } = await supabase.rpc('find_similar_posts', {
      p_title: data.title,
      p_locality_id: data.locality_id ?? null,
      p_category: data.category,
      p_threshold: 0.6,
      p_limit: 3,
    });

    if (!dupeErr && dupes && dupes.length > 0) {
      return { ok: false, duplicates: dupes as DuplicateHint[] };
    }
  }

  // 5. Generate unique slug
  const slug = slugify(data.title);

  // 6. Insert post shell
  const { data: post, error: postErr } = await supabase
    .from('content')
    .insert({
      type: 'problem',
      slug,
      author_id: user.id,
      locality_id: data.locality_id ?? null,
      source_lang: data.source_lang,
      source_modality: data.source_modality,
      visibility: data.visibility,
      tags_cache: data.tags ?? [],
    })
    .select('id')
    .single();

  if (postErr || !post) {
    if (postErr?.code === '23505') {
      const retrySlug = slugify(data.title);
      const { data: retryPost, error: retryErr } = await supabase
        .from('content')
        .insert({
          type: 'problem',
          slug: retrySlug,
          author_id: user.id,
          locality_id: data.locality_id ?? null,
          source_lang: data.source_lang,
          source_modality: data.source_modality,
          visibility: data.visibility,
          tags_cache: data.tags ?? [],
        })
        .select('id')
        .single();
      if (retryErr || !retryPost) {
        return { ok: false, error: 'Could not create problem. Please try again.' };
      }
      return finishInsert(supabase, retryPost.id, retrySlug, data, user.id);
    }
    return { ok: false, error: 'Could not create problem. Please try again.' };
  }

  return finishInsert(supabase, post.id, slug, data, user.id);
}

// ---------------------------------------------------------------------------
// Shared tail: problem_details + post_i18n + post_media
// ---------------------------------------------------------------------------

async function finishInsert(
  supabase: Awaited<ReturnType<typeof createClient>>,
  postId: string,
  slug: string,
  data: ReturnType<typeof createProblemSchema.parse>,
  userId: string,
): Promise<CreateProblemResult> {
  const rollback = () => supabase.from('content').delete().eq('id', postId);

  // 7. problem_details sidecar
  // NOTE: v2 problem_details has no `category` column — category lives on
  // content.category_id (FK), which we don't resolve yet (reads default to
  // 'other'). TODO[p3.0-followup]: map data.category → categories.id and set
  // content.category_id.
  const { error: detailErr } = await supabase.from('problem_details').insert({
    content_id: postId,
    severity: data.severity,
    status: 'reported',
    pincode: data.pincode ?? null,
    lat: data.lat ?? null,
    lng: data.lng ?? null,
  });

  if (detailErr) {
    await rollback();
    return { ok: false, error: 'Failed to save problem details. Please try again.' };
  }

  // 8. Append reference links to body as markdown (body may be empty when
  // the report is photo-only — `post_i18n.body` is NOT NULL, so default to '').
  let body = data.body ?? '';
  const links = data.links?.filter(Boolean) ?? [];
  if (links.length > 0) {
    const refsHeading = body.trim().length > 0 ? '\n\n**References**\n' : '**References**\n';
    body += refsHeading + links.map((l, i) => `${i + 1}. ${l}`).join('\n');
  }

  // 9. post_i18n
  const locale = data.source_lang.split('-')[0] ?? 'en';
  const { error: i18nErr } = await supabase.from('content_i18n').insert({
    content_id: postId,
    locale,
    title: data.title,
    body_md: body,
  });

  if (i18nErr) {
    await rollback();
    return { ok: false, error: 'Failed to save post content. Please try again.' };
  }

  // 10. Media — TODO[p3.0-followup]: wire to the v2 `media` table (C5); its
  // columns differ from the legacy post_media, so uploaded photos are not
  // persisted yet. Tracked in the converge plan's follow-ups.
  void userId;
  void data.media;

  // New problem must surface in the cached /problems list immediately.
  revalidateTag('problems-list');
  return { ok: true, slug };
}
