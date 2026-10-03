import { NextResponse, type NextRequest } from 'next/server';
import { createPublicClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const q = (searchParams.get('q') ?? '').trim().slice(0, 100);
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '8', 10), 20);

  if (q.length < 2) {
    return NextResponse.json({ localities: [] });
  }

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('localities')
    .select('id, name, slug')
    .ilike('name', `%${q}%`)
    .order('name')
    .limit(limit);

  if (error) {
    return NextResponse.json({ localities: [] }, { status: 500 });
  }

  return NextResponse.json({
    localities: (data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      slug: row.slug as string,
    })),
  });
}
