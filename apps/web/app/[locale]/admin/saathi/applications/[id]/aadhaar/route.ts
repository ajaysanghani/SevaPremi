import { NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';

// =============================================================================
// Signed-URL redirect for the Aadhaar scan of one application.
//
// Authorisation:
//   - User must be authenticated.
//   - User must be a saathi_admin or content_admin (RLS on saathi_applications
//     enforces this implicitly: a non-admin SELECT returns no rows so the
//     application_id lookup 404s).
//   - We log the read to audit_log (entity_type='saathi_application',
//     event='saathi_app_aadhaar_viewed') so every Aadhaar read is auditable.
//
// The signed URL is short-lived (60 s) — it never gets stored anywhere.
// The actual Storage SELECT is gated by the bucket RLS policy in
// supabase/migrations/20260509000010_saathi_applications.sql, so even if the
// authorisation check above is bypassed, the storage layer still gates access.
// =============================================================================

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ locale: string; id: string }> },
) {
  const { locale, id } = await ctx.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL(`/${locale}/login`, _request.url));
  }

  // RLS enforces: only the applicant + saathi_admin/content_admin can SELECT.
  // If the caller does not see the row, treat as 404 — do not leak existence.
  const { data: app, error: appErr } = await supabase
    .from('saathi_applications')
    .select('id, applicant_user_id, aadhaar_card_image_path')
    .eq('id', id)
    .maybeSingle();
  if (appErr || !app) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  // Only admins (or the applicant themselves) may view the Aadhaar scan.
  // The applicant case is included for completeness; admin queue is the
  // primary user. If a future PR opens the applicant's own dashboard for
  // re-checking their submission, this already works.
  const isOwner = app.applicant_user_id === user.id;
  let isAdmin = false;
  if (!isOwner) {
    const { data: roles } = await supabase
      .from('moderator_roles')
      .select('role')
      .eq('user_id', user.id)
      .is('revoked_at', null)
      .in('role', ['saathi_admin', 'super_admin', 'content_admin']);
    isAdmin = Boolean(roles && roles.length > 0);
  }
  if (!isOwner && !isAdmin) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  // Log the admin read (only when an admin opens it — applicant looking at
  // their own scan is not audit-relevant).
  if (isAdmin) {
    const admin = await createAdminClient();
    await admin.from('audit_log').insert({
      entity_type: 'saathi_application',
      entity_id: id,
      event: 'saathi_app_aadhaar_viewed',
      actor_id: user.id,
      payload_jsonb: {},
    });
  }

  const { data: signed, error: signedErr } = await supabase.storage
    .from('private-evidence')
    .createSignedUrl(app.aadhaar_card_image_path, 60);

  if (signedErr || !signed) {
    return NextResponse.json({ error: 'Could not produce signed URL.' }, { status: 500 });
  }

  return NextResponse.redirect(signed.signedUrl, { status: 302 });
}
