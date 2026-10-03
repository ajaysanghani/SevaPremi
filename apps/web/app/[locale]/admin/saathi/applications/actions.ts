'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { track } from '@sevapremi/analytics';
import { renderOfferLetter, renderCompletionCertificate } from '@sevapremi/pdf';
import { createClient, createAdminClient } from '@/lib/supabase/server';

// All three transitions go through SECURITY DEFINER RPC functions defined in
// supabase/migrations/20260509000020_saathi_application_state_machine.sql.
// We call them via `supabase.rpc(...)` so the function's role check + audit
// logging are atomic with the row update. No direct UPDATEs from this file.

const startReviewSchema = z.object({
  applicationId: z.string().uuid(),
});

const approveSchema = z.object({
  applicationId: z.string().uuid(),
  approvedDurationMonths: z.coerce.number().int().min(1).max(12),
  approvedHoursPerWeek: z.coerce.number().int().min(5).max(50),
});

const rejectSchema = z.object({
  applicationId: z.string().uuid(),
  reason: z.string().min(10).max(1000),
});

export type AdminActionResult = { ok: true } | { ok: false; error: string; field?: string };

export async function startReviewSaathiApplication(input: unknown): Promise<AdminActionResult> {
  const parsed = startReviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { error } = await supabase.rpc('saathi_app_start_review', {
    p_app_id: parsed.data.applicationId,
  });
  if (error) {
    return {
      ok: false,
      error: error.message.includes('not in submitted state')
        ? 'This application is not in the submitted state any more — refresh and try again.'
        : error.message.includes('not a saathi admin')
          ? 'You do not have permission to review applications.'
          : 'Could not start review. Please try again.',
    };
  }

  void track({
    event: 'saathi_application_review_started',
    locale: 'unknown',
    entity_type: 'saathi_application',
    entity_id: parsed.data.applicationId,
    stage: 'recruitment',
    viewer_personas: [],
  });

  revalidatePath('/[locale]/admin/saathi/applications', 'page');
  revalidatePath(`/[locale]/admin/saathi/applications/${parsed.data.applicationId}`, 'page');
  return { ok: true };
}

export async function approveSaathiApplication(input: unknown): Promise<AdminActionResult> {
  const parsed = approveSchema.safeParse(input);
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
  if (!user) redirect('/login');

  const { error } = await supabase.rpc('saathi_app_approve', {
    p_app_id: parsed.data.applicationId,
    p_approved_duration_months: parsed.data.approvedDurationMonths,
    p_approved_hours_per_week: parsed.data.approvedHoursPerWeek,
  });
  if (error) {
    return {
      ok: false,
      error: error.message.includes('not in under_review state')
        ? 'This application has moved on. Refresh to see the latest state.'
        : error.message.includes('not a saathi admin')
          ? 'You do not have permission to approve applications.'
          : 'Could not approve. Please try again.',
    };
  }

  void track({
    event: 'saathi_application_approved',
    locale: 'unknown',
    entity_type: 'saathi_application',
    entity_id: parsed.data.applicationId,
    stage: 'recruitment',
    viewer_personas: [],
    approved_duration_months: parsed.data.approvedDurationMonths,
    approved_hours_per_week: parsed.data.approvedHoursPerWeek,
  });

  // -- Offer-letter PDF (PR 3) --------------------------------------------
  // Render + upload + attach. Failures here do NOT roll back the approval —
  // an admin can re-trigger generation later (out of scope for this PR; we
  // log to console for visibility). The DB row stays without
  // offer_letter_path until that happens, and the dashboard shows the
  // "Generating offer letter — refresh in a minute." placeholder.
  try {
    await generateAndAttachOfferLetter(parsed.data.applicationId, user.id);
  } catch (err) {
    console.error('[saathi.approve] offer-letter generation failed:', err);
  }

  revalidatePath('/[locale]/admin/saathi/applications', 'page');
  revalidatePath(`/[locale]/admin/saathi/applications/${parsed.data.applicationId}`, 'page');
  revalidatePath('/[locale]/saathi/dashboard', 'page');
  return { ok: true };
}

// -----------------------------------------------------------------------------
// generateAndAttachOfferLetter
//
// Runs after `saathi_app_approve` succeeds. Steps:
//   1. Read the freshly-approved row + the mentor's profile (service role —
//      we already trust the caller because the RPC just role-checked them).
//   2. Render the PDF via @sevapremi/pdf.
//   3. Upload the PDF to documents/saathi/<app_id>/offer-letter.pdf.
//   4. Hash the buffer (SHA-256) and UPDATE saathi_applications with
//      offer_letter_path / sha256 / generated_at.
//
// The bucket has no INSERT policy for `authenticated` — only the service
// role can write. By design.
// -----------------------------------------------------------------------------
async function generateAndAttachOfferLetter(
  applicationId: string,
  approverUserId: string,
): Promise<void> {
  const admin = await createAdminClient();

  const { data: app, error: appErr } = await admin
    .from('saathi_applications')
    .select(
      'id, legal_full_name, locality_text, approved_duration_months, approved_hours_per_week, mentor_user_id, approved_at, status',
    )
    .eq('id', applicationId)
    .single();
  if (appErr || !app) {
    throw new Error(`application ${applicationId} not found after approve`);
  }
  if (
    app.status !== 'approved' ||
    !app.approved_duration_months ||
    !app.approved_hours_per_week ||
    !app.approved_at
  ) {
    throw new Error(`application ${applicationId} is not in a render-ready state`);
  }

  // Mentor name — fall back to a friendly "Your SevaPremi mentor" if profile
  // username is missing. Approver = mentor by design (single-mentor model).
  const { data: mentor } = await admin
    .from('profiles')
    .select('username, full_name')
    .eq('id', app.mentor_user_id ?? approverUserId)
    .maybeSingle();
  const mentorName =
    (mentor?.full_name as string | undefined)?.trim() ||
    (mentor?.username as string | undefined)?.trim() ||
    'Your SevaPremi mentor';

  const { buffer, sha256: digest } = await renderOfferLetter({
    applicationReference: applicationId.slice(0, 8),
    legalFullName: app.legal_full_name,
    localityText: app.locality_text,
    approvedDurationMonths: app.approved_duration_months,
    approvedHoursPerWeek: app.approved_hours_per_week,
    mentorName,
    approvedAtIso: app.approved_at,
  });

  const path = `saathi/${applicationId}/offer-letter.pdf`;

  const { error: uploadErr } = await admin.storage.from('documents').upload(path, buffer, {
    contentType: 'application/pdf',
    upsert: true, // idempotent re-runs (e.g. retry after transient failure)
  });
  if (uploadErr) {
    throw new Error(`offer-letter upload failed: ${uploadErr.message}`);
  }

  const { error: attachErr } = await admin
    .from('saathi_applications')
    .update({
      offer_letter_path: path,
      offer_letter_sha256: digest,
      offer_letter_generated_at: new Date().toISOString(),
    })
    .eq('id', applicationId);
  if (attachErr) {
    throw new Error(`offer-letter attach failed: ${attachErr.message}`);
  }
}

export async function rejectSaathiApplication(input: unknown): Promise<AdminActionResult> {
  const parsed = rejectSchema.safeParse(input);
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
  if (!user) redirect('/login');

  const { error } = await supabase.rpc('saathi_app_reject', {
    p_app_id: parsed.data.applicationId,
    p_reason: parsed.data.reason,
  });
  if (error) {
    return {
      ok: false,
      error: error.message.includes('already terminal')
        ? 'This application has moved on. Refresh to see the latest state.'
        : error.message.includes('not a saathi admin')
          ? 'You do not have permission to reject applications.'
          : 'Could not reject. Please try again.',
    };
  }

  void track({
    event: 'saathi_application_rejected',
    locale: 'unknown',
    entity_type: 'saathi_application',
    entity_id: parsed.data.applicationId,
    stage: 'recruitment',
    viewer_personas: [],
  });

  revalidatePath('/[locale]/admin/saathi/applications', 'page');
  revalidatePath(`/[locale]/admin/saathi/applications/${parsed.data.applicationId}`, 'page');
  revalidatePath('/[locale]/saathi/dashboard', 'page');
  return { ok: true };
}

// =============================================================================
// Completion lifecycle (PR 4) — mentor-only sign-off + certificate generation.
// =============================================================================

const completionIdSchema = z.object({
  applicationId: z.string().uuid(),
});

export async function approveCompletionSaathiApplication(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = completionIdSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { error } = await supabase.rpc('saathi_app_approve_completion', {
    p_app_id: parsed.data.applicationId,
  });
  if (error) {
    return {
      ok: false,
      error: error.message.includes('not the mentor')
        ? 'Only the assigned mentor can approve completion.'
        : error.message.includes('completion_requested')
          ? 'This application is not awaiting completion sign-off — refresh and try again.'
          : error.message.includes('not a saathi admin')
            ? 'You do not have permission to approve completions.'
            : 'Could not approve completion. Please try again.',
    };
  }

  void track({
    event: 'saathi_application_completed',
    locale: 'unknown',
    entity_type: 'saathi_application',
    entity_id: parsed.data.applicationId,
    stage: 'recruitment',
    viewer_personas: [],
  });

  // -- Certificate PDF (PR 4) -----------------------------------------------
  // Same fail-soft pattern as the offer letter: log and proceed. The applicant
  // sees a placeholder until the next regen runs.
  try {
    await generateAndAttachCertificate(parsed.data.applicationId);
  } catch (err) {
    console.error('[saathi.approveCompletion] certificate generation failed:', err);
  }

  revalidatePath('/[locale]/admin/saathi/applications', 'page');
  revalidatePath(`/[locale]/admin/saathi/applications/${parsed.data.applicationId}`, 'page');
  revalidatePath('/[locale]/admin/saathi/mentees', 'page');
  revalidatePath('/[locale]/saathi/dashboard', 'page');
  return { ok: true };
}

export async function revertCompletionSaathiApplication(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = completionIdSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { error } = await supabase.rpc('saathi_app_revert_completion', {
    p_app_id: parsed.data.applicationId,
  });
  if (error) {
    return {
      ok: false,
      error: error.message.includes('not the mentor')
        ? 'Only the assigned mentor can revert completion.'
        : error.message.includes('completion_requested')
          ? 'This application is not awaiting completion sign-off — refresh and try again.'
          : 'Could not revert. Please try again.',
    };
  }

  void track({
    event: 'saathi_application_completion_reverted',
    locale: 'unknown',
    entity_type: 'saathi_application',
    entity_id: parsed.data.applicationId,
    stage: 'recruitment',
    viewer_personas: [],
  });

  revalidatePath(`/[locale]/admin/saathi/applications/${parsed.data.applicationId}`, 'page');
  revalidatePath('/[locale]/admin/saathi/mentees', 'page');
  revalidatePath('/[locale]/saathi/dashboard', 'page');
  return { ok: true };
}

// =============================================================================
// Mentor reassignment (super_admin override)
// =============================================================================

const reassignMentorSchema = z.object({
  applicationId: z.string().uuid(),
  newMentorId: z.string().uuid(),
});

export async function reassignSaathiMentor(input: unknown): Promise<AdminActionResult> {
  const parsed = reassignMentorSchema.safeParse(input);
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
  if (!user) redirect('/login');

  const { error } = await supabase.rpc('saathi_app_reassign_mentor', {
    p_app_id: parsed.data.applicationId,
    p_new_mentor_id: parsed.data.newMentorId,
  });
  if (error) {
    return {
      ok: false,
      error: error.message.includes('only super_admin')
        ? 'Only super_admin can reassign mentors.'
        : error.message.includes('not an active saathi_admin or super_admin')
          ? 'The chosen user is not an active saathi_admin or super_admin.'
          : error.message.includes('not in a reassignable state')
            ? 'This application is not in a state that can be reassigned (must be approved or completion_requested).'
            : 'Could not reassign mentor. Please try again.',
    };
  }

  void track({
    event: 'saathi_application_mentor_reassigned',
    locale: 'unknown',
    entity_type: 'saathi_application',
    entity_id: parsed.data.applicationId,
    stage: 'recruitment',
    viewer_personas: [],
  });

  revalidatePath(`/[locale]/admin/saathi/applications/${parsed.data.applicationId}`, 'page');
  revalidatePath('/[locale]/admin/saathi/mentees', 'page');
  revalidatePath('/[locale]/saathi/dashboard', 'page');
  return { ok: true };
}

// -----------------------------------------------------------------------------
// generateAndAttachCertificate — runs after approve_completion.
// Reads the now-completed row, renders the certificate, uploads, attaches.
// -----------------------------------------------------------------------------
async function generateAndAttachCertificate(applicationId: string): Promise<void> {
  const admin = await createAdminClient();

  const { data: app, error: appErr } = await admin
    .from('saathi_applications')
    .select(
      'id, status, legal_full_name, locality_text, approved_duration_months, hours_logged, mentor_user_id, completion_approved_at, completion_certificate_id',
    )
    .eq('id', applicationId)
    .single();
  if (appErr || !app) {
    throw new Error(`application ${applicationId} not found after completion approval`);
  }
  if (
    app.status !== 'completed' ||
    !app.completion_approved_at ||
    !app.completion_certificate_id ||
    !app.approved_duration_months
  ) {
    throw new Error(`application ${applicationId} is not in a render-ready state for certificate`);
  }

  const { data: mentor } = await admin
    .from('profiles')
    .select('username, full_name')
    .eq('id', app.mentor_user_id ?? '00000000-0000-0000-0000-000000000000')
    .maybeSingle();
  const mentorName =
    (mentor?.full_name as string | undefined)?.trim() ||
    (mentor?.username as string | undefined)?.trim() ||
    'Your SevaPremi mentor';

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

  const { buffer, sha256: digest } = await renderCompletionCertificate({
    certificateId: app.completion_certificate_id,
    legalFullName: app.legal_full_name,
    localityText: app.locality_text,
    approvedDurationMonths: app.approved_duration_months,
    hoursLogged: app.hours_logged ?? 0,
    mentorName,
    completionApprovedAtIso: app.completion_approved_at,
    appUrl,
  });

  const path = `saathi/${applicationId}/certificate.pdf`;
  const { error: uploadErr } = await admin.storage.from('documents').upload(path, buffer, {
    contentType: 'application/pdf',
    upsert: true,
  });
  if (uploadErr) {
    throw new Error(`certificate upload failed: ${uploadErr.message}`);
  }

  const { error: attachErr } = await admin
    .from('saathi_applications')
    .update({
      completion_certificate_path: path,
      completion_certificate_sha256: digest,
    })
    .eq('id', applicationId);
  if (attachErr) {
    throw new Error(`certificate attach failed: ${attachErr.message}`);
  }
}
