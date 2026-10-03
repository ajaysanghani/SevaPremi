'use server';

import { createClient, createAdminClient } from '@/lib/supabase/server';
import { extractInspirationMetadata } from '@sevapremi/ai';
import { submitInspirationSchema, type InspirationExtractResult } from '@sevapremi/validators';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ExtractResult =
  | { ok: true; data: InspirationExtractResult }
  | { ok: false; error: string };

export type SubmitInspirationResult =
  | { ok: true; slug: string }
  | { ok: false; error: string; field?: string };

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

// ---------------------------------------------------------------------------
// Server action: extract URL metadata via AI (Haiku 4.5)
// Hard rule 3: AI never silently writes — extraction is read-only inference,
// result shown to user for confirmation before any DB write.
// ---------------------------------------------------------------------------

export async function extractInspirationUrl(url: string): Promise<ExtractResult> {
  try {
    new URL(url);
  } catch {
    return { ok: false, error: 'Please enter a valid URL.' };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    // Require a session: the LLM call costs money and the extract endpoint is a
    // reachable server action even though /inspiration/new redirects anon users.
    // Never let a cookie-less caller drive Claude or write ai_interactions.
    if (!user) {
      return { ok: false, error: 'Sign in to extract a URL.' };
    }

    const raw = await extractInspirationMetadata({ source_url: url });

    const admin = await createAdminClient();
    void admin.from('ai_interactions').insert({
      surface: 'inspiration_extract',
      model: raw.model,
      input_tokens: raw.input_tokens,
      output_tokens: raw.output_tokens,
      cost_usd: raw.cost_usd.toFixed(6),
      latency_ms: raw.latency_ms,
      source_entity_type: 'url',
      actor_id: user.id,
    });

    const data: InspirationExtractResult = {
      source_platform: raw.source_platform,
      source_creator_handle: raw.source_creator_handle ?? undefined,
      source_language: raw.source_language ?? undefined,
      source_thumbnail_url: raw.source_thumbnail_url ?? undefined,
    };
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      error: 'Could not extract URL metadata. You can fill in the details manually.',
    };
  }
}

// ---------------------------------------------------------------------------
// Server action: submit inspiration
// Inserts: posts shell → post_i18n → inspiration_details
// ---------------------------------------------------------------------------

export async function submitInspiration(input: unknown): Promise<SubmitInspirationResult> {
  // 1. Validate
  const parsed = submitInspirationSchema.safeParse(input);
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
    return { ok: false, error: 'You must be signed in to share an inspiration.' };
  }

  // 3. Generate slug
  const slug = slugify(data.title);

  // 4. Insert post shell (type='inspiration', visibility='public')
  const { data: post, error: postErr } = await supabase
    .from('content')
    .insert({
      type: 'inspiration',
      slug,
      author_id: user.id,
      source_lang: data.source_lang,
      visibility: 'public',
      tags_cache: [],
    })
    .select('id')
    .single();

  if (postErr || !post) {
    if (postErr?.code === '23505') {
      // Slug collision — retry once
      const retrySlug = slugify(data.title);
      const { data: retryPost, error: retryErr } = await supabase
        .from('content')
        .insert({
          type: 'inspiration',
          slug: retrySlug,
          author_id: user.id,
          source_lang: data.source_lang,
          visibility: 'public',
          tags_cache: [],
        })
        .select('id')
        .single();
      if (retryErr || !retryPost) {
        return { ok: false, error: 'Could not create inspiration. Please try again.' };
      }
      return finishInsert(supabase, retryPost.id, retrySlug, data);
    }
    return { ok: false, error: 'Could not create inspiration. Please try again.' };
  }

  return finishInsert(supabase, post.id, slug, data);
}

// ---------------------------------------------------------------------------
// Tail: post_i18n + inspiration_details
// ---------------------------------------------------------------------------

async function finishInsert(
  supabase: Awaited<ReturnType<typeof createClient>>,
  postId: string,
  slug: string,
  data: ReturnType<typeof submitInspirationSchema.parse>,
): Promise<SubmitInspirationResult> {
  const rollback = () => supabase.from('content').delete().eq('id', postId);

  // 5. content_i18n
  const locale = data.source_lang.split('-')[0] ?? 'en';
  const { error: i18nErr } = await supabase.from('content_i18n').insert({
    content_id: postId,
    locale,
    title: data.title,
    body_md: data.commentary,
  });

  if (i18nErr) {
    await rollback();
    return { ok: false, error: 'Failed to save content. Please try again.' };
  }

  // 6. inspiration_details sidecar — workflow_state='in_review' (editorial
  // approves → 'active' before public visibility).
  // NOTE: v2 dropped source_thumbnail_url (now a storage triple) and
  // applicable_categories/locality_types. TODO[p3.0-followup]: persist the
  // thumbnail to the storage triple + re-add applicable_* if reinstated.
  const { error: detailErr } = await supabase.from('inspiration_details').insert({
    content_id: postId,
    source_url: data.source_url,
    source_platform: data.source_platform,
    source_creator_handle: data.source_creator_handle ?? null,
    source_language: data.source_language ?? null,
    workflow_state: 'in_review',
  });

  if (detailErr) {
    await rollback();
    return { ok: false, error: 'Failed to save inspiration details. Please try again.' };
  }

  return { ok: true, slug };
}
