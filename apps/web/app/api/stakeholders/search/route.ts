import { NextResponse, type NextRequest } from 'next/server';
import { createPublicClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

// Read-only org picker for the action-circle "associate an organisation" flow.
// Anon read; RLS exposes public, non-deleted stakeholders.
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const q = (searchParams.get('q') ?? '').trim().slice(0, 100);
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '8', 10), 20);

  if (q.length < 2) {
    return NextResponse.json({ orgs: [] });
  }

  const supabase = createPublicClient();
  const { data } = await supabase
    .from('stakeholders')
    .select('id, name, slug, kind, verified')
    .is('deleted_at', null)
    .ilike('name', `%${q}%`)
    .order('verified', { ascending: false })
    .order('name')
    .limit(limit);

  return NextResponse.json({
    orgs: (data ?? []).map((r) => ({
      id: r.id as string,
      name: r.name as string,
      slug: r.slug as string,
      kind: (r.kind as string | null) ?? null,
      verified: Boolean(r.verified),
    })),
  });
}
