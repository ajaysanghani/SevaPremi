import { revalidateTag } from 'next/cache';
import { type NextRequest, NextResponse } from 'next/server';

const KNOWN_TAGS = new Set([
  'missions-list',
  'action-circles-list',
  'problems-list',
  'stories-list',
  'events-list',
  'solutions-list',
]);

export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'REVALIDATE_SECRET not configured' }, { status: 500 });
  }

  const auth = req.headers.get('authorization') ?? '';
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const tag = searchParams.get('tag');

  if (!tag) {
    return NextResponse.json({ error: 'tag query param required' }, { status: 400 });
  }
  if (!KNOWN_TAGS.has(tag)) {
    return NextResponse.json(
      { error: `Unknown tag. Known tags: ${[...KNOWN_TAGS].join(', ')}` },
      { status: 400 },
    );
  }

  revalidateTag(tag);
  return NextResponse.json({ revalidated: true, tag });
}
