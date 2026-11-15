import { ImageResponse } from 'next/og';
import { routing } from '@/i18n/routing';
import { ogLogoSrc } from '@/lib/og-logo';

export const alt = 'Why join SevaPremi — co-create India’s future, one locality at a time';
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
        background: 'linear-gradient(135deg, #064e3b 0%, #0f4f4d 60%, #022c2a 100%)',
        padding: '64px 80px',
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
            backgroundColor: '#065f46',
            color: '#a7f3d0',
            fontSize: 14,
            fontWeight: 600,
            letterSpacing: 2,
            textTransform: 'uppercase',
            padding: '6px 16px',
            borderRadius: 999,
            alignSelf: 'flex-start',
          }}
        >
          Why join SevaPremi
        </span>
        <p
          style={{
            color: '#ffffff',
            fontSize: 56,
            fontWeight: 700,
            lineHeight: 1.15,
            margin: 0,
            maxWidth: 1000,
          }}
        >
          Together, let us co-create India&apos;s future.
        </p>
        <p style={{ color: '#e0962a', fontSize: 32, fontWeight: 600, margin: 0 }}>
          One locality at a time.
        </p>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ color: '#a7f3d0', fontSize: 18 }}>sevapremi.com/be-a-sevapremi</span>
        <span style={{ color: '#a7f3d0', fontSize: 18 }}>10 personas · 4 engines · 1 charter</span>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
