import { ImageResponse } from 'next/og';
import { getStakeholder, STAKEHOLDER_SLUGS } from '@/app/[locale]/stakeholders/content';
import type { Accent } from '@/app/[locale]/stakeholders/content/_schema';

// Rendered once per known kind at build time; unknown kinds 404 without running code.
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return STAKEHOLDER_SLUGS.map((kind) => ({ kind }));
}

// Accent → hex (ImageResponse uses inline styles, not Tailwind tokens). Mirrors
// the design-system accents in apps/web/app/globals.css.
const ACCENT_HEX: Record<Accent, string> = {
  primary: '#176865',
  terracotta: '#C45A3A',
  saffron: '#E37633',
  indigo: '#1E2A5E',
  success: '#047857',
};

export async function GET(_request: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const data = getStakeholder(kind);
  if (!data) return new Response('Not found', { status: 404 });

  const accent = ACCENT_HEX[data.accent];
  const headline = `${data.headline.pre}${data.headline.accent}${data.headline.post}`;
  const lede = data.lede.length > 150 ? `${data.lede.slice(0, 147)}…` : data.lede;

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: '#FAF6EE',
        padding: '80px',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          width: '96px',
          height: '12px',
          borderRadius: '999px',
          background: accent,
        }}
      />
      <div
        style={{
          display: 'flex',
          marginTop: '36px',
          color: accent,
          fontSize: '28px',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '2px',
        }}
      >
        {data.eyebrow}
      </div>
      <div
        style={{
          display: 'flex',
          marginTop: '24px',
          color: '#14181F',
          fontSize: '66px',
          fontWeight: 800,
          lineHeight: 1.08,
          maxWidth: '1040px',
        }}
      >
        {headline}
      </div>
      <div
        style={{
          display: 'flex',
          marginTop: '28px',
          color: '#55555F',
          fontSize: '30px',
          fontWeight: 400,
          lineHeight: 1.35,
          maxWidth: '980px',
        }}
      >
        {lede}
      </div>
      <div style={{ display: 'flex', flex: 1 }} />
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '24px',
        }}
      >
        <div style={{ display: 'flex', color: '#55555F' }}>
          India&apos;s hyperlocal problem-solving platform
        </div>
        <div style={{ display: 'flex', color: accent, fontWeight: 700 }}>sevapremi.com</div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers: { 'Cache-Control': 'public, max-age=31536000, immutable' },
    },
  );
}
