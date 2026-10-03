import { NextResponse } from 'next/server';
import { z } from 'zod';

export const runtime = 'nodejs';

const schema = z.object({
  q: z.string().min(2).max(200),
});

type SearchResult = {
  label: string;
  context: string;
  lat: number;
  lng: number;
  placeId: number;
};

let lastCallAt = 0;
const MIN_GAP_MS = 1100;

async function throttle() {
  const now = Date.now();
  const wait = Math.max(0, lastCallAt + MIN_GAP_MS - now);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCallAt = Date.now();
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = schema.safeParse({ q: searchParams.get('q') });
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  }
  const { q } = parsed.data;

  const base = process.env.NOMINATIM_URL ?? 'https://nominatim.openstreetmap.org';
  const email = process.env.NOMINATIM_CONTACT_EMAIL ?? '';
  const url = new URL('/search', base);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('q', q);
  url.searchParams.set('limit', '6');
  url.searchParams.set('countrycodes', 'in');
  url.searchParams.set('addressdetails', '0');
  url.searchParams.set('accept-language', 'en');
  if (email) url.searchParams.set('email', email);

  await throttle();

  let resp: Response;
  try {
    resp = await fetch(url.toString(), {
      headers: {
        'User-Agent': `SevaPremi/0.1 (${email || 'no-contact'})`,
        Referer: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
      },
    });
  } catch {
    return NextResponse.json({ error: 'upstream_unreachable' }, { status: 502 });
  }

  if (!resp.ok) {
    return NextResponse.json({ error: 'upstream_error', status: resp.status }, { status: 502 });
  }

  const data = (await resp.json()) as Array<{
    display_name?: string;
    name?: string;
    lat?: string;
    lon?: string;
    place_id?: number;
  }>;

  const results: SearchResult[] = data
    .filter((r) => r.lat && r.lon)
    .map((r) => {
      const parts = (r.display_name ?? '').split(',').map((s) => s.trim());
      const label = r.name || parts[0] || 'Unknown';
      const context = parts.slice(1, 4).join(', ');
      return {
        label,
        context,
        lat: parseFloat(r.lat!),
        lng: parseFloat(r.lon!),
        placeId: r.place_id ?? 0,
      };
    });

  return NextResponse.json(results);
}
