import { NextResponse, type NextRequest } from 'next/server';
import { createPublicClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const q = (searchParams.get('q') ?? '').trim().slice(0, 100);
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '8', 10), 20);

  if (q.length < 2) {
    return NextResponse.json({ tags: [] });
  }

  const supabase = createPublicClient();

  // Search canonical_tag first, then fall back to aliases array contains.
  // Two queries unioned client-side to avoid a complex OR on an array column.
  const [byTag, byAlias] = await Promise.all([
    supabase
      .from('tags')
      .select('id, canonical_tag')
      .eq('status', 'approved')
      .ilike('canonical_tag', `%${q}%`)
      .order('canonical_tag')
      .limit(limit),
    supabase
      .from('tags')
      .select('id, canonical_tag')
      .eq('status', 'approved')
      .contains('aliases', [q.toLowerCase()])
      .order('canonical_tag')
      .limit(limit),
  ]);

  const seen = new Set<string>();
  const results: { id: string; canonical_tag: string }[] = [];

  for (const row of [...(byTag.data ?? []), ...(byAlias.data ?? [])]) {
    if (!seen.has(row.id as string)) {
      seen.add(row.id as string);
      results.push({ id: row.id as string, canonical_tag: row.canonical_tag as string });
    }
  }

  return NextResponse.json({
    tags: results.slice(0, limit).map((r) => ({
      id: r.id,
      label: r.canonical_tag,
    })),
  });
}
