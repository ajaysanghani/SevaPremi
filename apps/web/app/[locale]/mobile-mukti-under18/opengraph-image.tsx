import { ImageResponse } from 'next/og';
import { routing } from '@/i18n/routing';
import { ogLogoSrc } from '@/lib/og-logo';

export const alt = 'Mobile Mukti Under 18 — what if your child did not need a smartphone?';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Prerendered at build time, one per locale.
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// The page's own palette: khadi ground, indigo ink, terracotta and saffron.
const KHADI = '#FAF6EE';
const INDIGO = '#1E2A5E';
const TERRACOTTA = '#7E3420';
const SAFFRON = '#E37633';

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
        backgroundColor: KHADI,
        padding: '56px 72px',
        fontFamily: 'serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoSrc}
          alt="SevaPremi"
          width={220}
          height={66}
          style={{ height: 66, width: 'auto' }}
        />
        <span
          style={{
            display: 'flex',
            backgroundColor: 'rgba(196, 90, 58, 0.12)',
            color: TERRACOTTA,
            fontSize: 22,
            fontWeight: 700,
            padding: '8px 22px',
            borderRadius: 999,
          }}
        >
          Mobile Mukti Under 18
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <span style={{ display: 'flex', width: 120, height: 8, backgroundColor: SAFFRON }} />
        <p
          style={{
            color: INDIGO,
            fontSize: 66,
            fontWeight: 700,
            lineHeight: 1.1,
            margin: 0,
            maxWidth: 1020,
          }}
        >
          What if your child didn’t need a smartphone?
        </p>
        <p style={{ color: TERRACOTTA, fontSize: 32, fontWeight: 600, margin: 0, maxWidth: 960 }}>
          Less scrolling. More living. Help build it with us.
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          color: 'rgba(30, 42, 94, 0.75)',
          fontSize: 24,
        }}
      >
        <span style={{ display: 'flex' }}>sevapremi.com/mobile-mukti-under18</span>
        <span style={{ display: 'flex' }}>Parents · Educators · Community leaders</span>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
