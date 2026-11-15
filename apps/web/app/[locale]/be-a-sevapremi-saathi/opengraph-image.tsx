import { ImageResponse } from 'next/og';
import { routing } from '@/i18n/routing';
import { ogLogoSrc } from '@/lib/og-logo';
import { fellowship } from './content';

export const alt = 'SevaPremi Saathi Fellowship';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Prerendered at build time, one per locale.
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function OgImage() {
  const logoSrc = await ogLogoSrc();
  return new ImageResponse(
    <div
      style={{
        width: 1200,
        height: 630,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: '#1e1b4b',
        padding: '60px 72px',
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoSrc}
          alt="SevaPremi"
          width={240}
          height={72}
          style={{ height: 72, width: 'auto', filter: 'brightness(0) invert(1)' }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <span
          style={{
            display: 'flex',
            backgroundColor: '#312e81',
            color: '#a5b4fc',
            fontSize: 14,
            fontWeight: 600,
            letterSpacing: 2,
            textTransform: 'uppercase',
            padding: '6px 16px',
            borderRadius: 999,
            alignSelf: 'flex-start',
          }}
        >
          {fellowship.hero.eyebrow}
        </span>
        <p
          style={{
            color: '#f5f3ff',
            fontSize: 56,
            fontWeight: 700,
            lineHeight: 1.15,
            margin: 0,
            maxWidth: 1000,
          }}
        >
          {fellowship.hero.title}
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          gap: 16,
          color: '#c7d2fe',
          fontSize: 22,
          fontWeight: 600,
        }}
      >
        <span style={{ display: 'flex' }}>{fellowship.meta.ogDescription}</span>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
