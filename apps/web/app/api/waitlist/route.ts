import { NextResponse } from 'next/server';
import { z } from 'zod';

const schema = z.object({
  email: z.string().email(),
  topic: z.string().min(1).max(64),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }
  // TODO: persist to Supabase once DB is provisioned.
  console.info('[waitlist]', parsed.data);
  return NextResponse.json({ ok: true });
}
