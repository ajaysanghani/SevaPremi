import { NextResponse } from 'next/server';
import { createPublicClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const revalidate = 3600;

export async function GET() {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('categories')
    .select('id, label, slug, icon')
    .is('parent_id', null)
    .order('display_order', { ascending: true })
    .order('label', { ascending: true })
    .limit(50);

  if (error) {
    return NextResponse.json({ categories: [] }, { status: 500 });
  }

  return NextResponse.json({
    categories: (data ?? []).map((row) => ({
      id: row.id as string,
      label: row.label as string,
      slug: row.slug as string,
      icon: (row.icon as string | null) ?? null,
    })),
  });
}
