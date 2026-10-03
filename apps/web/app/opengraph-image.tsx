import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'SevaPremi — Together, let us co-create India’s future. One locality at a time.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const APP_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.sevapremi.com';
const LOGO_URL = `${APP_URL}/brand/sevapremi-logo.png`;

export default async function OgImage() {
  return new ImageResponse(
    <div
      style={{
        width: 1200,
        height: 630,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: 'linear-gradient(135deg, #176865 0%, #0f4f4d 60%, #0a3a38 100%)',
        padding: '64px 80px',
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={LOGO_URL}
          alt="SevaPremi"
          width={280}
          height={84}
          style={{ height: 84, width: 'auto', filter: 'brightness(0) invert(1)' }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <p
          style={{
            color: '#ffffff',
            fontSize: 64,
            fontWeight: 700,
            lineHeight: 1.1,
            margin: 0,
            maxWidth: 1000,
          }}
        >
          Together, let us co-create India&apos;s future.
        </p>
        <p
          style={{
            color: '#e0962a',
            fontSize: 38,
            fontWeight: 600,
            lineHeight: 1.2,
            margin: 0,
          }}
        >
          One locality at a time.
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid rgba(255,255,255,0.15)',
          paddingTop: 20,
        }}
      >
        <span style={{ color: '#bcdedc', fontSize: 18 }}>sevapremi.com</span>
        <span style={{ color: '#bcdedc', fontSize: 18 }}>
          India&apos;s hyperlocal problem-solving platform
        </span>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
