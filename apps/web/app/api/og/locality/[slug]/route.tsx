import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';
import { localitySlug, localityLayerLabel } from '@sevapremi/validators';
import { getLocalityContent } from '@/lib/locality-content';

export const runtime = 'nodejs';

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await params;
  const parsed = localitySlug.safeParse(rawSlug);
  if (!parsed.success) {
    return new Response('Invalid locality slug', { status: 400 });
  }
  const slug = parsed.data;
  const url = new URL(request.url);
  const localeParam = url.searchParams.get('locale');
  const locale = localeParam ?? 'en';

  const content = getLocalityContent(slug);
  const label = content?.label_en ?? slug.charAt(0).toUpperCase() + slug.slice(1);
  const layer = content?.layer ?? 'locality';

  const t = await getTranslations({ locale, namespace: 'localityHub.og' });
  const eyebrow = t('eyebrow', { layer: localityLayerLabel(layer) });
  const tagline = t('tagline');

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
          display: 'flex',
          alignItems: 'baseline',
          marginTop: '40px',
          color: '#0f172a',
          fontSize: '120px',
          fontWeight: 800,
          lineHeight: 1,
        }}
      >
        {label}
      </div>
      {content?.one_liner_en && (
        <div
          style={{
            marginTop: '24px',
            fontSize: '32px',
            color: '#475569',
            fontWeight: 500,
            maxWidth: '900px',
          }}
        >
          {content.one_liner_en}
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
