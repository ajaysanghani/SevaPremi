'use server';

import { revalidatePath } from 'next/cache';
import { track } from '@sevapremi/analytics';
import { verificationDecisionSchema } from '@sevapremi/validators';
import { createClient, createAdminClient } from '@/lib/supabase/server';

export type VerifierActionResult =
  | { ok: true }
  | { ok: false; error: string; code?: 'forbidden' | 'not_found' | 'wrong_state' | 'invalid' };

// ---------------------------------------------------------------------------
// approveTemplate — flip a solution_blueprint_details row from in_review → verified.
//   RLS update-reviewer policy + enforce_solution_status_transition trigger
//   (migration 20260512000010) reject the update if the caller is not a
//   verifier-in-scope / editorial OR if the row is not currently in_review.
//   Trigger auto-stamps verified_at; this action sets verified_by +
//   verification_notes explicitly.
// PostHog: solution_blueprint_verified
// audit_log: solution_blueprint_verified
// ---------------------------------------------------------------------------

export async function approveTemplate(
  postId: string,
  notes: string | undefined,
  locale: string,
): Promise<VerifierActionResult> {
  // Validate decision shape (notes is optional, ≤ 500 chars per PR 0 schema).
  const parsed = verificationDecisionSchema.safeParse({
    decision: 'approve',
    notes: notes && notes.trim().length > 0 ? notes : undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: 'Invalid input.', code: 'invalid' };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false, error: 'You must be signed in.', code: 'forbidden' };
  }

  // Fetch row to surface a clean error message for wrong-state / missing.
  // RLS reviewer-SELECT lets verifier/editorial read in_review rows; the
  // returning UPDATE will additionally fail if the trigger rejects.
  const { data: row } = await supabase
    .from('content')
    .select(
      'id, slug, solution_blueprint_details!solution_blueprint_details_content_id_fkey ( status:workflow_state )',
    )
    .eq('id', postId)
    .eq('type', 'solution_blueprint')
    .single();

  if (!row) return { ok: false, error: 'Template not found.', code: 'not_found' };
  const detail = Array.isArray(row.solution_blueprint_details)
    ? row.solution_blueprint_details[0]
    : row.solution_blueprint_details;
  if (!detail) return { ok: false, error: 'Template not found.', code: 'not_found' };
  if (detail.status !== 'in_review') {
    return {
      ok: false,
      error: 'This template is no longer in review. Refresh the queue.',
      code: 'wrong_state',
    };
  }

  const { error: updateErr } = await supabase
    .from('solution_blueprint_details')
    .update({
      workflow_state: 'active',
      verified_by: user.id,
      verification_notes: parsed.data.notes ?? null,
    })
    .eq('content_id', postId);

  if (updateErr) {
    // 42501 = insufficient_privilege (RLS rejected); 23514 = check_violation
    // (trigger rejected the transition).
    if ((updateErr as { code?: string }).code === '42501') {
      return {
        ok: false,
        error: 'You are not authorised to verify this template.',
        code: 'forbidden',
      };
    }
    if ((updateErr as { code?: string }).code === '23514') {
      return { ok: false, error: 'Illegal status transition.', code: 'wrong_state' };
    }
    return { ok: false, error: 'Could not verify this template. Please try again.' };
  }

  void track({
    event: 'solution_blueprint_verified',
    locale,
    entity_type: 'solution_blueprint',
    entity_id: postId,
    stage: 'solution_verified',
    viewer_personas: [],
  });

  const admin = await createAdminClient();
  void admin.from('audit_log').insert({
    entity_type: 'solution_blueprint',
    entity_id: postId,
    event: 'solution_blueprint_verified',
    actor_id: user.id,
    payload_jsonb: { slug: row.slug, has_notes: Boolean(parsed.data.notes) },
  });

  revalidatePath(`/${locale}/admin/verification-queue`, 'page');
  revalidatePath(`/${locale}/solution-blueprints`, 'page');
  revalidatePath(`/${locale}/solution-blueprints/${row.slug}`, 'page');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// rejectTemplate — flip a solution_blueprint_details row from in_review → rejected.
//   Sets rejected_reason from notes. Author can edit + resubmit (PR 7
//   adds the edit flow); for now the rejected row stays visible only to
//   author + reviewers.
// PostHog: solution_blueprint_rejected
// audit_log: solution_blueprint_rejected
// ---------------------------------------------------------------------------

export async function rejectTemplate(
  postId: string,
  notes: string | undefined,
  locale: string,
): Promise<VerifierActionResult> {
  const parsed = verificationDecisionSchema.safeParse({
    decision: 'reject',
    notes: notes && notes.trim().length > 0 ? notes : undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: 'Invalid input.', code: 'invalid' };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false, error: 'You must be signed in.', code: 'forbidden' };
  }

  const { data: row } = await supabase
    .from('content')
    .select(
      'id, slug, solution_blueprint_details!solution_blueprint_details_content_id_fkey ( status:workflow_state )',
    )
    .eq('id', postId)
    .eq('type', 'solution_blueprint')
    .single();

  if (!row) return { ok: false, error: 'Template not found.', code: 'not_found' };
  const detail = Array.isArray(row.solution_blueprint_details)
    ? row.solution_blueprint_details[0]
    : row.solution_blueprint_details;
  if (!detail) return { ok: false, error: 'Template not found.', code: 'not_found' };
  if (detail.status !== 'in_review') {
    return {
      ok: false,
      error: 'This template is no longer in review. Refresh the queue.',
      code: 'wrong_state',
    };
  }

  const { error: updateErr } = await supabase
    .from('solution_blueprint_details')
    .update({
      workflow_state: 'rejected',
      verified_by: user.id, // attributing the rejecter same way as approver
      rejected_reason: parsed.data.notes ?? null,
    })
    .eq('content_id', postId);

  if (updateErr) {
    if ((updateErr as { code?: string }).code === '42501') {
      return {
        ok: false,
        error: 'You are not authorised to act on this template.',
        code: 'forbidden',
      };
    }
    if ((updateErr as { code?: string }).code === '23514') {
      return { ok: false, error: 'Illegal status transition.', code: 'wrong_state' };
    }
    return { ok: false, error: 'Could not reject this template. Please try again.' };
  }

  void track({
    event: 'solution_blueprint_rejected',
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
    event: 'solution_blueprint_rejected',
    actor_id: user.id,
    payload_jsonb: { slug: row.slug, has_notes: Boolean(parsed.data.notes) },
  });

  revalidatePath(`/${locale}/admin/verification-queue`, 'page');
  revalidatePath(`/${locale}/solution-blueprints/${row.slug}`, 'page');
  return { ok: true };
}
