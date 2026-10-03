import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { track } from '@sevapremi/analytics';

// =============================================================================
// Applicant offer-letter download — produces a 60-second signed URL and
// 302-redirects to it.
//
// Authorisation:
//   - Authenticated (redirect to /login otherwise).
//   - The `documents` bucket SELECT policy gates by row ownership: applicant
//     can only read their OWN application's document (or admins can read
//     any). If neither, the signed-URL request fails and we 404.
// =============================================================================

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  ctx: { params: Promise<{ locale: string; id: string }> },
) {
  const { locale, id } = await ctx.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL(`/${locale}/login`, request.url));
  }

  // Applicant SELECTs are scoped to their own row by RLS; admins see all.
  const { data: app } = await supabase
    .from('saathi_applications')
    .select('id, applicant_user_id, offer_letter_path, status')
    .eq('id', id)
    .maybeSingle();
  if (!app || !app.offer_letter_path) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  const { data: signed, error } = await supabase.storage
    .from('documents')
    .createSignedUrl(app.offer_letter_path, 60, { download: 'offer-letter.pdf' });
  if (error || !signed) {
    return NextResponse.json({ error: 'Could not produce signed URL.' }, { status: 500 });
  }

  void track({
    event: 'saathi_offer_letter_downloaded',
    locale,
    entity_type: 'saathi_application',
    entity_id: id,
    stage: 'recruitment',
    viewer_personas: [],
  });

  return NextResponse.redirect(signed.signedUrl, { status: 302 });
}
