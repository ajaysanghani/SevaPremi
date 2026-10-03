import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { track } from '@sevapremi/analytics';

// Admin offer-letter download — separate from the applicant route so admin
// activity surfaces distinctly in analytics. RLS on the `documents` bucket
// allows admins to SELECT any path under saathi/<app_id>/.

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

  const { data: app } = await supabase
    .from('saathi_applications')
    .select('id, offer_letter_path')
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
    event: 'saathi_offer_letter_admin_downloaded',
    locale,
    entity_type: 'saathi_application',
    entity_id: id,
    stage: 'recruitment',
    viewer_personas: [],
  });

  return NextResponse.redirect(signed.signedUrl, { status: 302 });
}
