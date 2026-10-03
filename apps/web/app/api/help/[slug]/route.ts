import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { searchParams } = new URL(req.url);
  const locale = searchParams.get('locale') ?? 'en';

  const supabase = await createClient();

  async function fetchArticle(loc: string) {
    return supabase
      .from('help_articles')
      .select('slug, locale, title, summary_md, related_slugs, video_url')
      .eq('slug', slug)
      .eq('locale', loc)
      .not('published_at', 'is', null)
      .lte('published_at', new Date().toISOString())
      .single();
  }

  const { data, error } = await fetchArticle(locale);

  if (error || !data) {
    if (locale !== 'en') {
      const { data: enData } = await fetchArticle('en');
      if (enData) {
        return NextResponse.json(enData, {
          headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' },
        });
      }
    }
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  return NextResponse.json(data, {
    headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' },
  });
}
