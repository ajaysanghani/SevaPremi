import { ImageResponse } from 'next/og';
import { getCategoryContent } from '@/lib/category-content';

export const runtime = 'nodejs';

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const content = getCategoryContent(slug);
  const label =
    content?.label_en ?? slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ');
  const oneLiner = content?.one_liner_en ?? null;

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
        CATEGORY · SEVAPREMI
      </div>
      <div
        style={{
          marginTop: '40px',
          color: '#0f172a',
          fontSize: '96px',
          fontWeight: 800,
          lineHeight: 1.05,
          maxWidth: '1000px',
        }}
      >
        {label}
      </div>
      {oneLiner && (
        <div
          style={{
            marginTop: '24px',
            fontSize: '32px',
            color: '#475569',
            fontWeight: 500,
            maxWidth: '900px',
          }}
        >
          {oneLiner}
        </div>
      )}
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
        <div>India's civic problem-resolution network</div>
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
