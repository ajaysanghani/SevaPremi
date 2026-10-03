'use server';

import { revalidatePath } from 'next/cache';
import { track } from '@sevapremi/analytics';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import {
  solutionBlueprintDraftInput,
  type SolutionBlueprintDraftInput,
  BLUEPRINT_SECTION_ORDER,
  isPremiumSectionDefault,
  LEGACY_KIND_TO_SECTION_KEY,
} from '@sevapremi/validators';

export type CreateDraftResult =
  | { ok: true; slug: string; postId: string }
  | { ok: false; error: string; field?: string };

export type SubmitForReviewResult = { ok: true; slug: string } | { ok: false; error: string };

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
  return base ? `${base}-${suffix}` : `template-${suffix}`;
}

// ---------------------------------------------------------------------------
// createDraft — author submits the form. Writes:
//   1. posts shell (type='solution_blueprint', visibility='public',
//      moderation_status='visible')
//   2. post_i18n (locale, title, body)
//   3. solution_blueprint_details (status='draft', methodology, materials, estimates,
//      applicable_categories, applicable_locality_types, inspired_by_post_id)
// PostHog: solution_blueprint_drafted
// ---------------------------------------------------------------------------

export async function createDraft(
  input: unknown,
  locale: string,
  sections?: Record<string, string>,
): Promise<CreateDraftResult> {
  // 1. Validate
  const parsed = solutionBlueprintDraftInput.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      error: first?.message ?? 'Invalid input.',
      field: String(first?.path[0] ?? ''),
    };
  }
  const data: SolutionBlueprintDraftInput = parsed.data;

  // 2. Auth check
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: 'You must be signed in to author a template.' };
  }

  // 3. Insert posts shell (retry once on slug collision)
  const slug = slugify(data.title);
  const {
    post,
    slug: finalSlug,
    error: postErr,
  } = await insertPostShell(supabase, slug, user.id, locale, data.title);

  if (postErr || !post) {
    return { ok: false, error: postErr ?? 'Could not create template. Please try again.' };
  }

  // 4. post_i18n (title + body) — body holds the short summary; methodology
  //    is a dedicated column on solution_blueprint_details
  const localeShort = (locale.split('-')[0] ?? 'en').slice(0, 10);
  const { error: i18nErr } = await supabase.from('content_i18n').insert({
    content_id: post.id,
    locale: localeShort,
    title: data.title,
    body_md: data.summary,
  });

  if (i18nErr) {
    await supabase.from('content').delete().eq('id', post.id);
    return { ok: false, error: 'Failed to save content. Please try again.' };
  }

  // 5. solution_blueprint_details — RLS insert policy enforces status='draft' and
  //    posts.author_id = auth.uid()
  // v2 solution_blueprint_details: status → workflow_state; inspired_by_post_id →
  // inspired_by_content_id; applicable_categories/locality_types dropped.
  const { error: detailErr } = await supabase.from('solution_blueprint_details').insert({
    content_id: post.id,
    methodology_md: data.methodology_md,
    materials_required: data.materials_required,
    estimated_duration_days: data.estimated_duration_days ?? null,
    estimated_cost_inr_min: data.estimated_cost_inr_min ?? null,
    estimated_cost_inr_max: data.estimated_cost_inr_max ?? null,
    estimated_volunteers_min: data.estimated_volunteers_min ?? null,
    inspired_by_content_id: data.inspired_by_post_id ?? null,
    workflow_state: 'draft',
  });

  if (detailErr) {
    await supabase.from('content').delete().eq('id', post.id);
    return { ok: false, error: 'Failed to save template details. Please try again.' };
  }

  // 5b. blueprint_sections — the create wizard authors the 7 legacy strategy/execution
  //     parts, mapped onto BLUEPRINT_OUTLINE section_keys (P3.13 Slice 2). Only
  //     non-empty sections are written, as prose blocks; premium defaults gate
  //     Playbooks/SOPs/Toolkits. RLS insert policy enforces author owns the parent.
  if (sections) {
    const sectionRows = BLUEPRINT_SECTION_ORDER.map((kind, idx) => ({
      kind,
      idx,
      body: (sections[kind] ?? '').trim(),
    }))
      .filter((s) => s.body.length > 0)
      .map((s) => ({
        blueprint_content_id: post.id,
        section_key: LEGACY_KIND_TO_SECTION_KEY[s.kind],
        block_kind: 'prose',
        status: 'complete',
        body_md: s.body,
        position: s.idx,
        is_premium: isPremiumSectionDefault(s.kind),
        created_by: user.id,
      }));

    if (sectionRows.length > 0) {
      const { error: sectionErr } = await supabase
        .from('blueprint_sections')
        .upsert(sectionRows, { onConflict: 'blueprint_content_id,section_key' });
      if (sectionErr) {
        await supabase.from('content').delete().eq('id', post.id);
        return { ok: false, error: 'Failed to save blueprint sections. Please try again.' };
      }
    }
  }

  // 6. Observability: PostHog event + audit_log row.
  void track({
    event: 'solution_blueprint_drafted',
    locale,
    entity_type: 'solution_blueprint',
    entity_id: post.id,
    stage: 'solution_authored',
    viewer_personas: [],
  });

  const admin = await createAdminClient();
  void admin.from('audit_log').insert({
    entity_type: 'solution_blueprint',
    entity_id: post.id,
    event: 'solution_blueprint_drafted',
    actor_id: user.id,
    payload_jsonb: {
      slug: finalSlug,
      categories: data.applicable_categories,
      locality_types: data.applicable_locality_types,
      inspired_by_post_id: data.inspired_by_post_id ?? null,
    },
  });

  revalidatePath(`/${locale}/solution-blueprints`, 'page');
  return { ok: true, slug: finalSlug, postId: post.id };
}

// ---------------------------------------------------------------------------
// submitForReview — author flips status from draft to in_review.
//   Trigger enforce_solution_status_transition (migration 20260512000010)
//   auto-stamps submitted_for_review_at. RLS update-author policy enforces
//   that only the post author can perform this transition; the status check
//   constraint + trigger reject any other source/target pair.
// PostHog: solution_blueprint_submitted_for_review
// audit_log: solution_blueprint_submitted_for_review
// ---------------------------------------------------------------------------

export async function submitForReview(
  postId: string,
  locale: string,
): Promise<SubmitForReviewResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: 'You must be signed in to submit for review.' };
  }

  // Fetch current state so we can return a sensible error if the row is in
  // the wrong status (RLS may also silently match 0 rows).
  const { data: row } = await supabase
    .from('content')
    .select(
      'id, slug, author_id, solution_blueprint_details!solution_blueprint_details_content_id_fkey ( status:workflow_state )',
    )
    .eq('id', postId)
    .eq('type', 'solution_blueprint')
    .single();

  if (!row) {
    return { ok: false, error: 'Template not found.' };
  }
  if (row.author_id !== user.id) {
    return { ok: false, error: 'Only the author can submit this template.' };
  }
  const detail = Array.isArray(row.solution_blueprint_details)
    ? row.solution_blueprint_details[0]
    : row.solution_blueprint_details;
  if (!detail || detail.status !== 'draft') {
    return {
      ok: false,
      error: 'This template has already been submitted. Refresh to see its current status.',
    };
  }

  // Flip status. RLS author-update policy allows status ∈ {draft, in_review}.
  // The trigger enforces the legal transition AND auto-stamps
  // submitted_for_review_at.
  const { error: updateErr } = await supabase
    .from('solution_blueprint_details')
    .update({ workflow_state: 'in_review' })
    .eq('content_id', postId);

  if (updateErr) {
    return {
      ok: false,
      error: 'Could not submit for review. Please refresh and try again.',
    };
  }

  void track({
    event: 'solution_blueprint_submitted_for_review',
    locale,
    entity_type: 'solution_blueprint',
    entity_id: postId,
    stage: 'solution_authored',
    viewer_personas: [],
  });

  const admin = await createAdminClient();
  void admin.from('audit_log').insert({
    entity_type: 'solution_blueprint',
    entity_id: postId,
    event: 'solution_blueprint_submitted_for_review',
    actor_id: user.id,
    payload_jsonb: { slug: row.slug },
  });

  revalidatePath(`/${locale}/solution-blueprints`, 'page');
  revalidatePath(`/${locale}/solution-blueprints/${row.slug}`, 'page');
  return { ok: true, slug: row.slug as string };
}

// ---------------------------------------------------------------------------
// insertPostShell — insert the posts row, retry once on slug collision.
// ---------------------------------------------------------------------------

async function insertPostShell(
  supabase: Awaited<ReturnType<typeof createClient>>,
  slug: string,
  authorId: string,
  locale: string,
  title: string,
): Promise<{
  post: { id: string } | null;
  slug: string;
  error: string | null;
}> {
  const localeShort = (locale.split('-')[0] ?? 'en').slice(0, 10);
  const { data: post, error } = await supabase
    .from('content')
    .insert({
      type: 'solution_blueprint',
      slug,
      author_id: authorId,
      source_lang: localeShort,
      visibility: 'public',
      moderation_state: 'visible',
      tags_cache: [],
    })
    .select('id')
    .single();

  if (post && !error) {
    return { post, slug, error: null };
  }

  if (error?.code === '23505') {
    // Slug collision — retry once with a fresh suffix.
    const retrySlug = slugify(title);
    const { data: retryPost, error: retryErr } = await supabase
      .from('content')
      .insert({
        type: 'solution_blueprint',
        slug: retrySlug,
        author_id: authorId,
        source_lang: localeShort,
        visibility: 'public',
        moderation_state: 'visible',
        tags_cache: [],
      })
      .select('id')
      .single();

    if (retryPost && !retryErr) {
      return { post: retryPost, slug: retrySlug, error: null };
    }
  }

  return { post: null, slug, error: 'Could not create template. Please try again.' };
}
