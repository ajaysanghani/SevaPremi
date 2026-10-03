import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { track } from '@sevapremi/analytics';

// Admin certificate download — separate event so admin downloads don't
// inflate the applicant_certificate_downloaded counter.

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
    .select('id, completion_certificate_path')
    .eq('id', id)
    .maybeSingle();
  if (!app || !app.completion_certificate_path) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  const { data: signed, error } = await supabase.storage
    .from('documents')
    .createSignedUrl(app.completion_certificate_path, 60, {
      download: 'saathi-certificate.pdf',
    });
  if (error || !signed) {
    return NextResponse.json({ error: 'Could not produce signed URL.' }, { status: 500 });
  }

  void track({
    event: 'saathi_certificate_admin_downloaded',
    locale,
    entity_type: 'saathi_application',
    entity_id: id,
    stage: 'recruitment',
    viewer_personas: [],
  });

  return NextResponse.redirect(signed.signedUrl, { status: 302 });
}
