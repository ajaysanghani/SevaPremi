import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';

export const runtime = 'edge';

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || '?'
  );
}

export async function GET(request: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const url = new URL(request.url);
  const locale = url.searchParams.get('locale') ?? 'en';
  // Name is passed by generateMetadata so the edge route needs no DB read.
  const name = (url.searchParams.get('name') || username).slice(0, 80);

  const t = await getTranslations({ locale, namespace: 'profile' });
  const eyebrow = t('meta.ogEyebrow');
  const tagline = t('meta.ogTagline');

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
          color: '#065f46',
          fontSize: '24px',
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '2px',
        }}
      >
        {eyebrow}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '40px', marginTop: '56px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '200px',
            height: '200px',
            borderRadius: '100px',
            background: '#047857',
            color: '#ffffff',
            fontSize: '96px',
            fontWeight: 800,
            flexShrink: 0,
          }}
        >
          {initials(name)}
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: '88px',
            fontWeight: 800,
            color: '#0f172a',
            lineHeight: 1.05,
          }}
        >
          {name}
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1 }} />
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: '#64748b',
          fontSize: '24px',
        }}
      >
        <div>{tagline}</div>
        <div style={{ color: '#047857', fontWeight: 700 }}>sevapremi.com</div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    },
  );
}
