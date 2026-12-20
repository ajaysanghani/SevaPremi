import { ImageResponse } from 'next/og';
import { routing } from '@/i18n/routing';

export const alt = 'Mission to Movement: from an idea to a mission that brings people together';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Prerendered at build time, one per locale.
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

const TONES = ['#F1BA57', '#87C3BD', '#FAF6EE', '#E37633', '#2F8880'];
const COLUMNS = [1, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5];

export default function OgImage() {
  return new ImageResponse(
    <div
      style={{
        width: 1200,
        height: 630,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: '#1E2A5E',
        padding: '52px 72px 0',
        fontFamily: 'serif',
      }}
    >
      <p style={{ color: '#FFFFFF', fontSize: 34, fontWeight: 700, margin: 0 }}>SevaPremi</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <p style={{ color: '#FFFFFF', fontSize: 84, fontWeight: 700, margin: 0 }}>
          Mission to Movement
        </p>
        <p style={{ color: '#F7D690', fontSize: 34, margin: 0, maxWidth: 900 }}>
          From an idea in your mind to a mission that brings people together.
        </p>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        {COLUMNS.map((count, column) => (
          <div key={column} style={{ display: 'flex', flexDirection: 'column' }}>
            {Array.from({ length: count }, (_, row) => (
              <div
                key={row}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  marginTop: 6,
                }}
              >
                <div
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: TONES[(column * 2 + row * 3) % 5],
                  }}
                />
                <div
                  style={{
                    width: 36,
                    height: 24,
                    marginTop: 3,
                    borderRadius: '18px 18px 0 0',
                    backgroundColor: TONES[(column * 2 + row * 3) % 5],
                  }}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
