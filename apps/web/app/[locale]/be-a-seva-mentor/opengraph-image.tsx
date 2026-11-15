import { ImageResponse } from 'next/og';
import { routing } from '@/i18n/routing';
import { ogLogoSrc } from '@/lib/og-logo';

export const alt = 'Become a SevaMentor — guide future community leaders';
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
        backgroundImage: 'linear-gradient(135deg, #7E3420 0%, #9A3F27 55%, #5e2718 100%)',
        padding: '60px 72px',
        fontFamily: 'serif',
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
            backgroundColor: 'rgba(250, 246, 238, 0.16)',
            color: '#FAF6EE',
            fontSize: 16,
            fontWeight: 600,
            letterSpacing: 2,
            textTransform: 'uppercase',
            padding: '6px 18px',
            borderRadius: 999,
            alignSelf: 'flex-start',
          }}
        >
          For Mentors
        </span>
        <p
          style={{
            color: '#FAF6EE',
            fontSize: 60,
            fontWeight: 700,
            lineHeight: 1.1,
            margin: 0,
            maxWidth: 1000,
          }}
        >
          Become a SevaMentor
        </p>
        <p style={{ color: '#F3C9A8', fontSize: 30, fontWeight: 600, margin: 0, maxWidth: 920 }}>
          Guide future community builders. Share your experience.
        </p>
      </div>

      <div style={{ display: 'flex', color: 'rgba(250, 246, 238, 0.85)', fontSize: 22 }}>
        <span style={{ display: 'flex' }}>sevapremi.com/be-a-seva-mentor</span>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
