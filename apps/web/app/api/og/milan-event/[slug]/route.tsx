import { ImageResponse } from 'next/og';
import { createPublicClient } from '@/lib/supabase/server';

// Default (Node.js / Fluid Compute) runtime — no `runtime = 'edge'` per the
// platform guidance. ImageResponse works in either.

type EventRow = {
  slug: string;
  title: string;
  starts_at: string;
  venue: string;
  locality: { name: string } | { name: string }[] | null;
};

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const url = new URL(request.url);
  const localeParam = url.searchParams.get('locale');
  const locale = localeParam ?? 'en';

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('events')
    .select(
      `
      slug, title, starts_at, venue,
      locality:localities!inner ( name )
    `,
    )
    .eq('slug', slug)
    .eq('visibility', 'public')
    .maybeSingle();

  if (error || !data) {
    return new Response('Event not found', { status: 404 });
  }

  const event = data as unknown as EventRow;
  const localityName = Array.isArray(event.locality)
    ? (event.locality[0]?.name ?? '')
    : (event.locality?.name ?? '');

  const startDate = new Date(event.starts_at);
  const dateFmt = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const timeFmt = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' });
  const dateStr = dateFmt.format(startDate);
  const timeStr = timeFmt.format(startDate);

  const eyebrow = 'Sneh Milan';
  const whenLabel = 'When';
  const whereLabel = 'Where';

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(135deg, #ecfdf5 0%, #ffffff 60%, #d1fae5 100%)',
        padding: '80px',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          color: '#065f46',
          fontSize: '24px',
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '2px',
        }}
      >
        {eyebrow}
      </div>

      <div
        style={{
          marginTop: '32px',
          display: 'flex',
          fontSize: '72px',
          fontWeight: 800,
          color: '#0f172a',
          lineHeight: 1.1,
          maxWidth: '1040px',
        }}
      >
        {event.title}
      </div>

      <div style={{ display: 'flex', flex: 1 }} />

      <div
        style={{
          display: 'flex',
          gap: '64px',
          color: '#1e293b',
          fontSize: '28px',
          fontWeight: 500,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              color: '#047857',
              fontSize: '16px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '2px',
              marginBottom: '6px',
            }}
          >
            {whenLabel}
          </div>
          <div style={{ display: 'flex' }}>
            {dateStr} · {timeStr}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              color: '#047857',
              fontSize: '16px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '2px',
              marginBottom: '6px',
            }}
          >
            {whereLabel}
          </div>
          <div style={{ display: 'flex' }}>
            {event.venue}
            {localityName ? `, ${localityName}` : ''}
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: '40px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: '#64748b',
          fontSize: '22px',
        }}
      >
        <div>RSVP at sevapremi.com</div>
        <div style={{ color: '#047857', fontWeight: 700 }}>sevapremi.com</div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers: {
        // Events change less often than tags but more than localities. Day-long
        // cache is a reasonable middle ground; CDN serves the rendered PNG.
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      },
    },
  );
}
