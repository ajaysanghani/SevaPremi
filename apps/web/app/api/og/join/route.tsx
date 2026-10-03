import { ImageResponse } from 'next/og';
import { createPublicClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ref = searchParams.get('ref');
  let name = 'Someone';
  if (ref) {
    const publicClient = createPublicClient();
    const { data } = await publicClient
      .from('profiles')
      .select('display_name')
      .eq('referral_code', ref)
      .maybeSingle();
    if (data?.display_name) name = data.display_name as string;
  }

  const title = `${name} invited you to SevaPremi`;
  const subtitle = 'Meet neighbours, solve local problems, make your community better.';

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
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
          fontSize: '22px',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '2px',
          marginBottom: '32px',
        }}
      >
        SevaPremi
      </div>
      <div
        style={{
          fontSize: '64px',
          fontWeight: 800,
          color: '#0f172a',
          lineHeight: 1.1,
          maxWidth: '900px',
        }}
      >
        {title}
      </div>
      <div
        style={{
          marginTop: '24px',
          fontSize: '32px',
          color: '#475569',
          fontWeight: 500,
        }}
      >
        {subtitle}
      </div>
      <div style={{ flex: 1 }} />
      <div
        style={{
          color: '#047857',
          fontWeight: 700,
          fontSize: '24px',
        }}
      >
        sevapremi.com/join
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers: { 'Cache-Control': 'public, max-age=3600' },
    },
  );
}
